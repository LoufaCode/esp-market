-- « J'apporte » (le vendeur se déplace s'il le veut), choix d'un produit (taille, goût),
-- boîte à avis, chiffres jour par jour. Additif : l'ancien site continue de marcher pendant la mise en ligne.

alter table public.shops
  add column delivers boolean not null default false,
  add column delivery_places text[] not null default '{}' check (cardinality(delivery_places) <= 8),
  add column delivery_when text not null default '' check (char_length(delivery_when) <= 80),
  add column delivery_fee int not null default 0 check (delivery_fee between 0 and 5000),
  add column delivery_min int not null default 0 check (delivery_min between 0 and 100000);

alter table public.products
  add column options text[] not null default '{}' check (cardinality(options) <= 15),
  -- Service au devis (affiche, logo, réparation) : le prix affiché est un point de départ.
  add column price_from boolean not null default false;

alter table public.orders
  add column delivery boolean not null default false,
  add column fee int not null default 0 check (fee between 0 and 5000),
  drop constraint orders_pickup_check,
  add constraint orders_pickup_check check (char_length(pickup) <= 120);

create table public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('idee', 'souci', 'bravo')),
  text text not null check (char_length(btrim(text)) between 3 and 1000),
  reply text check (char_length(reply) <= 500),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create index feedback_open on public.feedback (open, created_at desc);
create index feedback_user on public.feedback (user_id, created_at desc);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- Liste courte écrite par un vendeur : espaces nettoyés, doublons et vides retirés, ordre gardé.
create function private.short_list(j jsonb, p_max int, p_len int) returns text[] language plpgsql immutable set search_path = '' as $$
declare
  r text[];
begin
  if jsonb_typeof(j) is distinct from 'array' then return '{}'; end if;
  select coalesce(array_agg(t order by o), '{}') into r from (
    select btrim(regexp_replace(x, '\s+', ' ', 'g')) as t, min(i) as o from jsonb_array_elements_text(j) with ordinality e(x, i) group by 1) l
  where t <> '';
  if cardinality(r) > p_max then raise exception '% choix au maximum', p_max; end if;
  if exists (select 1 from unnest(r) t where char_length(t) > p_len) then raise exception '% lettres au maximum par choix', p_len; end if;
  return r;
end $$;
revoke all on function private.short_list(jsonb, int, int) from public, anon, authenticated;


create or replace function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'logo', s.logo, 'cover', s.cover,
    'delivery', case when s.delivers then jsonb_build_object('places', to_jsonb(s.delivery_places), 'when', s.delivery_when, 'fee', s.delivery_fee, 'min', s.delivery_min) end, 'selling', s.selling, 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    'rating', (select round(avg(r.rating), 1) from public.reviews r where r.shop_id = s.id and not r.hidden),
    'ratings', (select count(*) from public.reviews r where r.shop_id = s.id and not r.hidden),
    'sales', (select count(*) from public.orders o where o.shop_id = s.id and o.status = 'done'))
$$;

create or replace function private.product_json(p public.products) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'vendorId', p.shop_id, 'name', p.name, 'price', p.price, 'oldPrice', p.old_price, 'unit', nullif(p.unit, ''),
    'category', p.category, 'images', to_jsonb(p.images), 'description', p.description, 'options', to_jsonb(p.options),
    'available', p.available and coalesce(p.stock, 1) > 0,
    'until', to_char(p.until, 'HH24:MI'), 'stock', p.stock, 'hidden', p.hidden, 'createdAt', private.ms(p.created_at),
    'orders', (select count(distinct o.id) from public.order_items i join public.orders o on o.id = i.order_id
               where i.product_id = p.id and o.status not in ('declined', 'cancelled') and o.created_at > now() - interval '7 days'),
    'waiting', (select count(*) from public.alerts a where a.product_id = p.id))
$$;

create or replace function private.order_json(o public.orders, p_seller boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'code', o.code, 'status', o.status, 'total', o.total, 'pickup', o.pickup, 'delivery', o.delivery, 'fee', o.fee, 'note', o.note, 'reason', o.reason,
    'createdAt', private.ms(o.created_at), 'vendorId', o.shop_id,
    'shopName', (select shop_name from public.shops where id = o.shop_id),
    'buyerName', o.buyer_name,
    -- Chacun voit le numéro de l'autre, et personne d'autre.
    'phone', case when p_seller then o.buyer_phone else (select whatsapp from public.shops where id = o.shop_id) end,
    'rating', (select rating from public.reviews where order_id = o.id),
    'items', (select jsonb_agg(jsonb_build_object('productId', i.product_id, 'name', i.name, 'price', i.price, 'qty', i.qty,
                'image', (select p.images[1] from public.products p where p.id = i.product_id)) order by i.position)
              from public.order_items i where i.order_id = o.id))
$$;

create or replace function public.save_shop(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  s public.shops;
  nm text := btrim(coalesce(p ->> 'shopName', ''));
  wa text := private.clean_phone(p ->> 'whatsapp');
  base text;
  sl text;
  lg text := nullif(p ->> 'logo', '');
  cv text := nullif(p ->> 'cover', '');
  img text;
  dv jsonb := nullif(p -> 'delivery', 'null'::jsonb);
  places text[] := private.short_list(p -> 'delivery' -> 'places', 8, 40);
begin
  if dv is not null and cardinality(places) = 0 then raise exception 'Indique au moins un endroit où tu apportes'; end if;
  -- Uniquement une photo de son propre dossier : jamais l'adresse d'un autre site.
  foreach img in array array_remove(array[lg, cv], null) loop
    if img !~ ('^' || u || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo non autorisée'; end if;
  end loop;
  if char_length(nm) not between 2 and 40 then raise exception 'Le nom de la boutique doit faire entre 2 et 40 lettres'; end if;
  select * into s from public.shops where owner_id = u for update;
  if s.status = 'suspended' then raise exception 'Ta boutique est suspendue'; end if;
  if s.id is null then
    if coalesce(p ->> 'terms', '') <> 'true' then raise exception 'Accepte d''abord les règles des vendeurs'; end if;
    base := coalesce(nullif(btrim(left(replace(private.norm(nm), ' ', '-'), 40), '-'), ''), 'boutique');
    sl := base;
    while exists (select 1 from public.shops where slug = sl) loop
      sl := base || '-' || substr(gen_random_uuid()::text, 1, 4);
    end loop;
    insert into public.shops (owner_id, slug, shop_name, first_name, promo, bio, color, whatsapp, logo, cover, terms_at, delivers, delivery_places, delivery_when, delivery_fee, delivery_min)
    values (u, sl, nm, btrim(p ->> 'firstName'), btrim(coalesce(p ->> 'promo', '')), btrim(coalesce(p ->> 'bio', '')), p ->> 'color', wa, lg, cv, now(), dv is not null, places,
      btrim(coalesce(dv ->> 'when', '')), coalesce((dv ->> 'fee')::int, 0), coalesce((dv ->> 'min')::int, 0));
    perform private.notify_admins('Boutique à valider : ' || nm);
    return;
  end if;
  update public.shops set first_name = btrim(p ->> 'firstName'), promo = btrim(coalesce(p ->> 'promo', '')),
    bio = btrim(coalesce(p ->> 'bio', '')), color = p ->> 'color',
    logo = lg, cover = cv where id = s.id;
  -- Un ancien onglet encore ouvert n'envoie pas ce réglage : on n'y touche pas.
  if p ? 'delivery' then
    update public.shops set delivers = dv is not null,
      delivery_places = case when dv is null then delivery_places else places end,
      delivery_when = case when dv is null then delivery_when else btrim(coalesce(dv ->> 'when', '')) end,
      delivery_fee = case when dv is null then delivery_fee else coalesce((dv ->> 'fee')::int, 0) end,
      delivery_min = case when dv is null then delivery_min else coalesce((dv ->> 'min')::int, 0) end
    where id = s.id;
  end if;
  -- L'image est visible tout de suite : l'admin est prévenu pour y jeter un œil.
  if s.status = 'active' and ((lg is not null and lg is distinct from s.logo) or (cv is not null and cv is distinct from s.cover)) then
    perform private.notify_admins(s.shop_name || ' a changé son image');
  end if;
  if s.status = 'pending' then
    update public.shops set shop_name = nm, whatsapp = wa where id = s.id;
  elsif nm <> s.shop_name or wa <> s.whatsapp then
    insert into public.shop_changes (shop_id, shop_name, whatsapp) values (s.id, nm, wa)
    on conflict (shop_id) do update set shop_name = excluded.shop_name, whatsapp = excluded.whatsapp, requested_at = now();
    perform private.notify_admins(s.shop_name || ' veut changer de nom ou de numéro');
  else
    delete from public.shop_changes where shop_id = s.id;
  end if;
end $$;

create or replace function public.save_product(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
  pid uuid := nullif(p ->> 'id', '')::uuid;
  img text;
  imgs text[] := coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'images', '[]')) x), '{}');
begin
  foreach img in array imgs loop
    if img !~ ('^' || s.owner_id || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo non autorisée'; end if;
  end loop;
  if pid is null then
    if (select count(*) from public.products where shop_id = s.id) >= 60 then raise exception '60 produits au maximum'; end if;
    insert into public.products (shop_id, name, price, category)
    values (s.id, btrim(p ->> 'name'), (p ->> 'price')::int, p ->> 'category') returning id into pid;
  elsif not exists (select 1 from public.products where id = pid and shop_id = s.id) then
    raise exception 'Produit introuvable';
  end if;
  update public.products set
    name = btrim(p ->> 'name'), price = (p ->> 'price')::int, old_price = (p ->> 'oldPrice')::int, unit = btrim(coalesce(p ->> 'unit', '')),
    category = p ->> 'category', images = imgs, description = btrim(coalesce(p ->> 'description', '')),
    available = coalesce((p ->> 'available')::boolean, true), until = nullif(p ->> 'until', '')::time, stock = (p ->> 'stock')::int
  where id = pid;
  if p ? 'priceFrom' then update public.products set price_from = coalesce((p ->> 'priceFrom')::boolean, false) where id = pid; end if;
  if p ? 'options' then update public.products set options = private.short_list(p -> 'options', 15, 30) where id = pid; end if;
  perform private.notify_back(pid);
  return pid;
end $$;

drop function public.place_order(uuid, jsonb, text, text, text, text);
create function public.place_order(p_shop uuid, p_items jsonb, p_name text, p_phone text, p_pickup text default '', p_note text default '', p_delivery boolean default false, p_total int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  ph text := private.clean_phone(p_phone);
  nm text := btrim(coalesce(p_name, ''));
  s public.shops;
  o public.orders;
  p public.products;
  it record;
  n int := 0;
  sum_total bigint := 0;
  dfee int := 0;
begin
  if char_length(nm) < 2 or char_length(nm) > 60 then raise exception 'Indique ton prénom'; end if;
  select * into s from public.shops where id = p_shop and status = 'active';
  if s.id is null then raise exception 'Cette boutique n''est plus en ligne'; end if;
  if s.owner_id = u then raise exception 'Tu ne peux pas commander dans ta propre boutique'; end if;
  if ph = s.whatsapp then raise exception 'C''est le numéro du vendeur. Mets le tien'; end if;
  if p_delivery then
    if not s.delivers then raise exception '% n''apporte plus les commandes. Choisis un rendez-vous', s.shop_name; end if;
    if char_length(btrim(coalesce(p_pickup, ''))) < 3 then raise exception 'Indique où on te l''apporte'; end if;
    dfee := s.delivery_fee;
  end if;
  -- Verrou par acheteur : deux clics rapides ne contournent pas les limites.
  perform 1 from public.profiles where id = u for update;
  if (select count(*) from public.orders where buyer_id = u and status = 'sent') >= 5 then
    raise exception 'Tu as déjà 5 commandes sans réponse';
  end if;
  if (select count(*) from public.orders where buyer_id = u and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Trop de commandes aujourd''hui';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'Choisis au moins un produit';
  end if;

  insert into public.orders (code, buyer_id, shop_id, buyer_name, buyer_phone, pickup, note, delivery, fee, total)
  values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)), u, s.id, nm, ph,
          btrim(coalesce(p_pickup, '')), btrim(coalesce(p_note, '')), p_delivery, dfee, 1)
  returning * into o;

  -- Dans l'ordre des identifiants : deux commandes simultanées ne se bloquent pas l'une l'autre.
  for it in select (x ->> 'id')::uuid as id, nullif(x ->> 'option', '') as opt, sum((x ->> 'qty')::int) as qty
            from jsonb_array_elements(p_items) x group by 1, 2 order by 1, 2 loop
    if it.qty is null or it.qty not between 1 and 100 then raise exception 'Quantité invalide'; end if;
    select * into p from public.products where id = it.id and shop_id = s.id for update;
    if p.id is null then raise exception 'Un produit n''existe plus'; end if;
    if not private.is_live(p) then raise exception '% n''est plus disponible', p.name; end if;
    if cardinality(p.options) > 0 and (it.opt is null or it.opt <> all (p.options)) then raise exception 'Choisis une option pour %', p.name; end if;
    if cardinality(p.options) = 0 then it.opt := null; end if;
    if p.stock is not null then
      if p.stock < it.qty then raise exception 'Il ne reste que % × %', p.stock, p.name; end if;
      update public.products set stock = stock - it.qty where id = p.id;
    end if;
    n := n + 1;
    insert into public.order_items (order_id, position, product_id, name, price, qty) values (o.id, n, p.id, p.name || coalesce(' (' || it.opt || ')', '') || case when p.price_from then ', prix de départ' else '' end, p.price, it.qty);
    sum_total := sum_total + p.price::bigint * it.qty;
  end loop;

  if p_delivery and sum_total < s.delivery_min then raise exception '% apporte à partir de % FCFA', s.shop_name, s.delivery_min; end if;
  -- Prix monté juste avant l'envoi : le client doit le voir avant de commander.
  if p_total is not null and p_total <> sum_total + dfee then raise exception 'Un prix vient de changer. Recharge la page'; end if;
  update public.orders set total = sum_total + dfee where id = o.id returning * into o;
  update public.profiles set phone = ph, name = nm where id = u;
  perform private.notify(s.owner_id, 'order', 'Nouvelle commande de ' || nm, '/vendeur');
  return private.order_json(o, false);
end $$;
revoke all on function public.place_order(uuid, jsonb, text, text, text, text, boolean, int) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, text, text, text, text, boolean, int) to authenticated;

create or replace function public.set_order_status(p_order uuid, p_status text, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  o public.orders;
  s public.shops;
  ok boolean := false;
begin
  select * into o from public.orders where id = p_order for update;
  select * into s from public.shops where id = o.shop_id;
  if s.owner_id = u then
    ok := (o.status, p_status) in (('sent', 'accepted'), ('sent', 'declined'), ('accepted', 'ready'), ('accepted', 'done'),
                                   ('accepted', 'declined'), ('ready', 'done'), ('ready', 'declined'));
  elsif o.buyer_id = u then
    ok := (o.status, p_status) in (('sent', 'cancelled'), ('accepted', 'cancelled'), ('accepted', 'done'), ('ready', 'done'));
  else
    raise exception 'Commande introuvable';
  end if;
  if not ok then raise exception 'La commande a déjà changé. Recharge la page'; end if;
  update public.orders set status = p_status, reason = nullif(btrim(coalesce(p_reason, '')), ''), updated_at = now() where id = o.id;
  if p_status in ('declined', 'cancelled') then perform private.restock(o.id); end if;
  if s.owner_id = u then
    perform private.notify(o.buyer_id, 'order', case p_status
      when 'accepted' then s.shop_name || ' a accepté ta commande'
      when 'ready' then s.shop_name || case when o.delivery then ' arrive avec ta commande' else ' : ta commande est prête' end
      when 'done' then 'Commande reçue. Donne ton avis sur ' || s.shop_name
      else s.shop_name || ' ne peut pas honorer ta commande' end, '/commandes');
  else
    perform private.notify(s.owner_id, 'order', o.buyer_name ||
      case p_status when 'cancelled' then ' a annulé sa commande' else ' a récupéré sa commande' end, '/vendeur');
  end if;
end $$;

-- ───────── Les chiffres, jour par jour ─────────
-- Vendeur : ses 30 derniers jours et ses produits les plus commandés.
create function public.shop_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
  d date := private.today();
begin
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', g.day,
        'views', (select count(*) from public.product_views v join public.products p on p.id = v.product_id where p.shop_id = s.id and v.day = g.day),
        'orders', coalesce(x.n, 0), 'revenue', coalesce(x.r, 0)) order by g.day)
      from (select (d - i) as day from generate_series(0, 29) i) g
      left join (select (created_at at time zone 'Africa/Dakar')::date as day, count(*) filter (where status not in ('declined', 'cancelled')) as n,
                   sum(total) filter (where status = 'done') as r
                 from public.orders where shop_id = s.id and created_at > now() - interval '32 days' group by 1) x on x.day = g.day),
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'n', t.n) order by t.n desc, t.name) from (
        select coalesce(p.name, i.name) as name, sum(i.qty) as n from public.order_items i join public.orders o on o.id = i.order_id
        left join public.products p on p.id = i.product_id
        where o.shop_id = s.id and o.status = 'done' and o.created_at > now() - interval '30 days' group by 1 order by 2 desc, 1 limit 5) t), '[]'),
    'again', (select count(*) from (select buyer_id from public.orders where shop_id = s.id and status = 'done' and buyer_id is not null
              group by 1 having count(*) > 1) c));
end $$;

create function public.admin_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d date := private.today();
  mo timestamptz := now() - interval '30 days';
begin
  perform private.admin();
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', g.day, 'visits', coalesce(v.n, 0), 'users', coalesce(u.n, 0),
        'orders', coalesce(x.n, 0), 'revenue', coalesce(x.r, 0)) order by g.day)
      from (select (d - i) as day from generate_series(0, 29) i) g
      left join (select day, count(*) as n from public.visits where day > d - 30 group by 1) v on v.day = g.day
      left join (select (created_at at time zone 'Africa/Dakar')::date as day, count(*) as n from public.profiles where created_at > now() - interval '32 days' group by 1) u on u.day = g.day
      left join (select (created_at at time zone 'Africa/Dakar')::date as day, count(*) as n, sum(total) filter (where status = 'done') as r
                 from public.orders where created_at > now() - interval '32 days' group by 1) x on x.day = g.day),
    'buyers', (select count(distinct buyer_id) from public.orders where created_at > mo and status = 'done'),
    'again', (select count(*) from (select buyer_id from public.orders where created_at > mo and status = 'done' and buyer_id is not null
              group by 1 having count(*) > 1) c),
    'delivered', (select count(*) from public.orders where created_at > mo and status = 'done' and delivery),
    'statuses', (select jsonb_build_object('done', count(*) filter (where status = 'done'), 'open', count(*) filter (where status in ('sent', 'accepted', 'ready')),
        'declined', count(*) filter (where status = 'declined'), 'cancelled', count(*) filter (where status = 'cancelled')) from public.orders where created_at > mo),
    'shops', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'n', t.n, 'revenue', t.r) order by t.n desc, t.name) from (
        select s.shop_name as name, count(*) as n, sum(o.total) as r from public.orders o join public.shops s on s.id = o.shop_id
        where o.created_at > mo and o.status = 'done' group by s.id order by 2 desc, 1 limit 8) t), '[]'),
    'products', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'n', t.n) order by t.n desc, t.name) from (
        select p.name, sum(i.qty) as n from public.order_items i join public.orders o on o.id = i.order_id join public.products p on p.id = i.product_id
        where o.created_at > mo and o.status = 'done' group by p.id order by 2 desc, 1 limit 8) t), '[]'),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'n', t.n) order by t.n desc, t.name) from (
        select p.category as name, count(distinct o.id) as n from public.order_items i join public.orders o on o.id = i.order_id join public.products p on p.id = i.product_id
        where o.created_at > mo and o.status = 'done' group by 1) t), '[]'),
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'kind', f.kind, 'text', f.text, 'reply', f.reply, 'open', f.open,
        'author', coalesce(f.author, 'Compte supprimé'), 'shop', f.shop, 'createdAt', private.ms(f.created_at)) order by f.open desc, f.id desc) from (
        select b.*, p.name as author, s.shop_name as shop from public.feedback b left join public.profiles p on p.id = b.user_id
        left join public.shops s on s.owner_id = b.user_id order by b.open desc, b.id desc limit 60) f), '[]'));
end $$;

-- ───────── Boîte à avis ─────────
create function public.send_feedback(p_kind text, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  if char_length(btrim(coalesce(p_text, ''))) < 3 then raise exception 'Écris au moins quelques mots'; end if;
  perform 1 from public.profiles where id = u for update;
  if (select count(*) from public.feedback where user_id = u and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Cinq messages par jour au maximum';
  end if;
  insert into public.feedback (user_id, kind, text) values (u, p_kind, btrim(p_text));
  perform private.notify_admins('Nouvel avis sur le site');
end $$;

create function public.my_feedback() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'kind', f.kind, 'text', f.text, 'reply', f.reply, 'open', f.open, 'createdAt', private.ms(f.created_at)) order by f.id desc), '[]')
  from (select * from public.feedback where user_id = private.me() order by id desc limit 20) f
$$;

create function public.admin_feedback(p_id bigint, p_reply text default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.feedback;
  t text := nullif(btrim(coalesce(p_reply, '')), '');
begin
  perform private.admin();
  update public.feedback set open = false, reply = coalesce(t, reply) where id = p_id returning * into f;
  if f.id is null then raise exception 'Avis introuvable'; end if;
  if t is not null and f.user_id is not null then
    perform private.notify(f.user_id, 'feedback', 'ESP Market a répondu à ton avis', '/avis');
  end if;
end $$;

revoke all on function public.shop_stats(), public.admin_stats(), public.send_feedback(text, text), public.my_feedback(), public.admin_feedback(bigint, text)
  from public, anon, authenticated;
grant execute on function public.shop_stats(), public.admin_stats(), public.send_feedback(text, text), public.my_feedback(), public.admin_feedback(bigint, text)
  to authenticated;
