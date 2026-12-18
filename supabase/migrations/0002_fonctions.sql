-- Les seules portes d'entrée de la base. Chaque fonction vérifie qui parle.

-- ───────── Outils internes ─────────
create function private.norm(t text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(translate(lower(t), 'àâäáãéèêëíîïóôöõúùûüçñ', 'aaaaaeeeeiiioooouuuucn'), '[^a-z0-9]+', ' ', 'g'))
$$;

create function private.today() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Africa/Dakar')::date
$$;

create function private.ms(t timestamptz) returns bigint language sql immutable set search_path = '' as $$
  select (extract(epoch from t) * 1000)::bigint
$$;

-- L'utilisateur connecté et non bloqué, sinon erreur.
create function private.me() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  b boolean;
begin
  select blocked into b from public.profiles where id = u;
  if b is null then raise exception 'Connecte-toi d''abord'; end if;
  if b then raise exception 'Ton compte est bloqué'; end if;
  return u;
end $$;

create function private.admin() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  if not exists (select 1 from public.profiles where id = u and role = 'admin') then
    raise exception 'Réservé à l''admin';
  end if;
  return u;
end $$;

create function private.my_shop() returns public.shops language plpgsql stable security definer set search_path = '' as $$
declare
  s public.shops;
begin
  select * into s from public.shops where owner_id = private.me();
  if s.id is null then raise exception 'Ouvre d''abord ta boutique'; end if;
  if s.status = 'suspended' then raise exception 'Ta boutique est suspendue'; end if;
  return s;
end $$;

create function private.notify(p_user uuid, p_kind text, p_title text, p_href text, p_product uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, href, product_id)
  select p_user, p_kind, p_title, p_href, p_product where p_user is not null
$$;

create function private.notify_admins(p_title text) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, href)
  select id, 'admin', p_title, '/admin' from public.profiles where role = 'admin'
$$;

create function private.log(p_action text, p_target text, p_detail text default '') returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_id, action, target, detail) values (auth.uid(), p_action, p_target, coalesce(p_detail, ''))
$$;

create function private.is_live(p public.products) returns boolean language sql stable security definer set search_path = '' as $$
  select p.available and not p.hidden and coalesce(p.stock, 1) > 0
     and (p.until is null or p.until > (now() at time zone 'Africa/Dakar')::time)
     and exists (select 1 from public.shops s where s.id = p.shop_id and s.selling and s.status = 'active')
$$;

-- Retour en vente : on prévient ceux qui attendaient.
create function private.notify_back(p_product uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.products;
begin
  select * into p from public.products where id = p_product;
  if p.id is null or not private.is_live(p) then return; end if;
  insert into public.notifications (user_id, kind, title, href, product_id)
  select a.user_id, 'back', p.name || ' est de nouveau disponible', '/p/' || p.id, p.id
  from public.alerts a where a.product_id = p.id;
  delete from public.alerts where product_id = p.id;
end $$;

create function private.clean_phone(t text) returns text language plpgsql immutable set search_path = '' as $$
declare
  d text := regexp_replace(coalesce(t, ''), '\D', '', 'g');
begin
  if d like '00%' then d := substr(d, 3); end if;
  -- Mobile sénégalais à 9 chiffres : on ajoute l'indicatif.
  if d ~ '^7[0-9]{8}$' then d := '221' || d; end if;
  if d !~ '^[1-9][0-9]{9,14}$' then raise exception 'Numéro WhatsApp invalide'; end if;
  return d;
end $$;

-- Profil créé à la première connexion.
create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'given_name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60))
  on conflict do nothing;
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function private.new_user();

-- ───────── Public ─────────
create function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'selling', s.selling, 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    'rating', (select round(avg(r.rating), 1) from public.reviews r where r.shop_id = s.id and not r.hidden),
    'ratings', (select count(*) from public.reviews r where r.shop_id = s.id and not r.hidden),
    'sales', (select count(*) from public.orders o where o.shop_id = s.id and o.status = 'done'))
$$;

create function private.product_json(p public.products) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'vendorId', p.shop_id, 'name', p.name, 'price', p.price, 'oldPrice', p.old_price, 'unit', nullif(p.unit, ''),
    'category', p.category, 'images', to_jsonb(p.images), 'description', p.description,
    'available', p.available and coalesce(p.stock, 1) > 0,
    'until', to_char(p.until, 'HH24:MI'), 'stock', p.stock, 'hidden', p.hidden, 'createdAt', private.ms(p.created_at),
    'orders', (select count(distinct o.id) from public.order_items i join public.orders o on o.id = i.order_id
               where i.product_id = p.id and o.status not in ('declined', 'cancelled') and o.created_at > now() - interval '7 days'),
    'waiting', (select count(*) from public.alerts a where a.product_id = p.id))
$$;

-- Tout ce qu'un visiteur voit. Le numéro WhatsApp n'y est pas.
create function public.catalog(p_campus text default 'esp') returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'vendors', coalesce((select jsonb_agg(private.shop_json(s) order by s.created_at) from public.shops s
                         where s.campus_id = p_campus and s.status = 'active'), '[]'),
    'products', coalesce((select jsonb_agg(private.product_json(x.p) order by x.created_at desc) from (
                  select p, p.created_at from public.products p join public.shops s on s.id = p.shop_id
                  where s.campus_id = p_campus and s.status = 'active' and not p.hidden
                  order by p.created_at desc limit 500) x), '[]'),
    'wishes', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'text', w.text, 'count', w.n) order by w.n desc) from (
                  select w.id, w.text, count(v.user_id) as n from public.wishes w join public.wish_votes v on v.wish_id = w.id
                  where w.campus_id = p_campus and not w.hidden and v.created_at > now() - interval '30 days'
                  group by w.id order by n desc limit 10) w), '[]'))
$$;

create function public.shop_reviews(p_shop uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.order_id, 'author', r.author, 'rating', r.rating, 'comment', r.comment,
    'createdAt', private.ms(r.created_at)) order by r.created_at desc), '[]')
  from (select r.* from public.reviews r join public.shops s on s.id = r.shop_id
        where r.shop_id = p_shop and s.status = 'active' and not r.hidden order by r.created_at desc limit 30) r
$$;

create function public.track(p_visitor uuid, p_product uuid default null, p_campus text default 'esp') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.campuses where id = p_campus) then return; end if;
  insert into public.visits (campus_id, visitor) values (p_campus, p_visitor) on conflict do nothing;
  -- Un vendeur qui regarde son propre produit ne compte pas.
  if p_product is not null and exists (select 1 from public.products p join public.shops s on s.id = p.shop_id
     where p.id = p_product and s.owner_id is distinct from auth.uid()) then
    insert into public.product_views (product_id, visitor) values (p_product, p_visitor) on conflict do nothing;
  end if;
end $$;

-- ───────── Mon espace ─────────
create function private.order_json(o public.orders, p_seller boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'code', o.code, 'status', o.status, 'total', o.total, 'pickup', o.pickup, 'note', o.note, 'reason', o.reason,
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

create function public.my_state() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  s public.shops;
  pr public.profiles;
begin
  select * into pr from public.profiles where id = u;
  if pr.id is null then return null; end if;
  select * into s from public.shops where owner_id = u;
  return jsonb_build_object(
    'user', jsonb_build_object('id', pr.id, 'name', pr.name, 'phone', pr.phone, 'admin', pr.role = 'admin', 'blocked', pr.blocked),
    'follows', coalesce((select jsonb_agg(shop_id) from public.follows where user_id = u), '[]'),
    'alerts', coalesce((select jsonb_agg(product_id) from public.alerts where user_id = u), '[]'),
    'notices', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'href', n.href, 'productId', n.product_id,
                 'read', n.read_at is not null, 'createdAt', private.ms(n.created_at)) order by n.id desc)
                 from (select * from public.notifications where user_id = u order by id desc limit 30) n), '[]'),
    'orders', coalesce((select jsonb_agg(private.order_json(x.o, false) order by x.created_at desc)
                 from (select o, o.created_at from public.orders o where o.buyer_id = u order by o.created_at desc limit 50) x), '[]'),
    'shop', case when s.id is null then null else private.shop_json(s) || jsonb_build_object(
        'whatsapp', s.whatsapp, 'reason', s.status_reason,
        'change', (select jsonb_build_object('shopName', c.shop_name, 'whatsapp', c.whatsapp) from public.shop_changes c where c.shop_id = s.id),
        'views', (select count(*) from public.product_views v join public.products p on p.id = v.product_id
                  where p.shop_id = s.id and v.day > private.today() - 7),
        'revenue', (select coalesce(sum(total), 0) from public.orders where shop_id = s.id and status = 'done' and created_at > now() - interval '7 days')) end,
    'shopProducts', coalesce((select jsonb_agg(private.product_json(p) order by p.created_at desc) from public.products p where p.shop_id = s.id), '[]'),
    'shopOrders', coalesce((select jsonb_agg(private.order_json(x.o, true) order by x.created_at desc)
                 from (select o, o.created_at from public.orders o where o.shop_id = s.id order by o.created_at desc limit 100) x), '[]'));
end $$;

create function public.toggle_follow(p_shop uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  delete from public.follows where user_id = u and shop_id = p_shop;
  if not found then insert into public.follows (user_id, shop_id) values (u, p_shop); end if;
end $$;

create function public.toggle_alert(p_product uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  delete from public.alerts where user_id = u and product_id = p_product;
  if not found then insert into public.alerts (user_id, product_id) values (u, p_product); end if;
end $$;

create function public.read_notices(p_id bigint default null) returns void language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now() where user_id = private.me() and read_at is null and (p_id is null or id = p_id)
$$;

create function public.add_wish(p_text text, p_campus text default 'esp') returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  t text := btrim(regexp_replace(p_text, '\s+', ' ', 'g'));
  w uuid;
begin
  if (select count(*) from public.wish_votes where user_id = u and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Cinq demandes par jour au maximum';
  end if;
  insert into public.wishes (campus_id, text, norm) values (p_campus, t, private.norm(t)) on conflict (campus_id, norm) do nothing;
  select id into w from public.wishes where campus_id = p_campus and norm = private.norm(t);
  insert into public.wish_votes (wish_id, user_id) values (w, u) on conflict do nothing;
end $$;

create function public.report(p_shop uuid, p_product uuid, p_reason text, p_details text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  if (select count(*) from public.reports where reporter_id = u and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Trop de signalements aujourd''hui';
  end if;
  if p_product is not null and not exists (select 1 from public.products where id = p_product and shop_id = p_shop) then
    raise exception 'Produit introuvable';
  end if;
  insert into public.reports (reporter_id, shop_id, product_id, reason, details)
  values (u, p_shop, p_product, p_reason, btrim(coalesce(p_details, '')));
  perform private.notify_admins('Nouveau signalement');
end $$;

create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  if exists (select 1 from public.orders where status in ('sent', 'accepted', 'ready')
             and (buyer_id = u or shop_id in (select id from public.shops where owner_id = u))) then
    raise exception 'Termine ou annule d''abord tes commandes en cours';
  end if;
  update public.orders set buyer_name = 'Compte supprimé', buyer_phone = '', note = '' where buyer_id = u;
  update public.reviews set author = 'Étudiant' where buyer_id = u;
  delete from auth.users where id = u;
end $$;

-- ───────── Commander ─────────
create function public.place_order(p_shop uuid, p_items jsonb, p_name text, p_phone text, p_pickup text default '', p_note text default '')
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
begin
  if char_length(nm) < 2 or char_length(nm) > 60 then raise exception 'Indique ton prénom'; end if;
  select * into s from public.shops where id = p_shop and status = 'active';
  if s.id is null then raise exception 'Cette boutique n''est plus en ligne'; end if;
  if s.owner_id = u then raise exception 'Tu ne peux pas commander dans ta propre boutique'; end if;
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

  insert into public.orders (code, buyer_id, shop_id, buyer_name, buyer_phone, pickup, note, total)
  values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)), u, s.id, nm, ph,
          btrim(coalesce(p_pickup, '')), btrim(coalesce(p_note, '')), 1)
  returning * into o;

  -- Dans l'ordre des identifiants : deux commandes simultanées ne se bloquent pas l'une l'autre.
  for it in select (x ->> 'id')::uuid as id, sum((x ->> 'qty')::int) as qty from jsonb_array_elements(p_items) x group by 1 order by 1 loop
    if it.qty is null or it.qty not between 1 and 100 then raise exception 'Quantité invalide'; end if;
    select * into p from public.products where id = it.id and shop_id = s.id for update;
    if p.id is null then raise exception 'Un produit n''existe plus'; end if;
    if not private.is_live(p) then raise exception '% n''est plus disponible', p.name; end if;
    if p.stock is not null then
      if p.stock < it.qty then raise exception 'Il ne reste que % × %', p.stock, p.name; end if;
      update public.products set stock = stock - it.qty where id = p.id;
    end if;
    n := n + 1;
    insert into public.order_items (order_id, position, product_id, name, price, qty) values (o.id, n, p.id, p.name, p.price, it.qty);
    sum_total := sum_total + p.price::bigint * it.qty;
  end loop;

  update public.orders set total = sum_total where id = o.id returning * into o;
  update public.profiles set phone = ph, name = nm where id = u;
  perform private.notify(s.owner_id, 'order', 'Nouvelle commande de ' || nm, '/vendeur');
  return private.order_json(o, false);
end $$;

create function private.restock(p_order uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  i record;
begin
  for i in select product_id, qty from public.order_items where order_id = p_order and product_id is not null order by product_id loop
    update public.products set stock = least(9999, stock + i.qty) where id = i.product_id and stock is not null;
    perform private.notify_back(i.product_id);
  end loop;
end $$;

-- Une commande avance dans un seul sens, et chacun n'a que ses propres gestes.
create function public.set_order_status(p_order uuid, p_status text, p_reason text default null) returns void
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
      when 'ready' then s.shop_name || ' : ta commande est prête'
      when 'done' then 'Commande récupérée. Donne ton avis sur ' || s.shop_name
      else s.shop_name || ' ne peut pas honorer ta commande' end, '/commandes');
  else
    perform private.notify(s.owner_id, 'order', o.buyer_name ||
      case p_status when 'cancelled' then ' a annulé sa commande' else ' a récupéré sa commande' end, '/vendeur');
  end if;
end $$;

create function public.add_review(p_order uuid, p_rating int, p_comment text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  o public.orders;
begin
  select * into o from public.orders where id = p_order and buyer_id = u and status = 'done';
  if o.id is null then raise exception 'Tu pourras donner ton avis une fois la commande récupérée'; end if;
  insert into public.reviews (order_id, shop_id, buyer_id, author, rating, comment)
  values (o.id, o.shop_id, u, split_part(o.buyer_name, ' ', 1), p_rating, btrim(coalesce(p_comment, '')))
  on conflict (order_id) do update set rating = excluded.rating, comment = excluded.comment;
end $$;

-- « Écrire » au vendeur sans commander : le numéro se donne un par un, 20 boutiques par jour au plus.
create function public.shop_contact(p_shop uuid) returns text language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  w text;
begin
  select whatsapp into w from public.shops where id = p_shop and status = 'active';
  if w is null then raise exception 'Cette boutique n''est plus en ligne'; end if;
  insert into public.contact_reads (user_id, shop_id, day) values (u, p_shop, private.today()) on conflict do nothing;
  if (select count(*) from public.contact_reads where user_id = u and day = private.today()) > 20 then
    raise exception 'Trop de contacts aujourd''hui';
  end if;
  return w;
end $$;

-- ───────── Vendeur ─────────
create function public.save_shop(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  s public.shops;
  nm text := btrim(coalesce(p ->> 'shopName', ''));
  wa text := private.clean_phone(p ->> 'whatsapp');
  base text;
  sl text;
begin
  if char_length(nm) not between 2 and 40 then raise exception 'Le nom de la boutique doit faire entre 2 et 40 lettres'; end if;
  select * into s from public.shops where owner_id = u for update;
  if s.status = 'suspended' then raise exception 'Ta boutique est suspendue'; end if;
  if s.id is null then
    base := coalesce(nullif(btrim(left(replace(private.norm(nm), ' ', '-'), 40), '-'), ''), 'boutique');
    sl := base;
    while exists (select 1 from public.shops where slug = sl) loop
      sl := base || '-' || substr(gen_random_uuid()::text, 1, 4);
    end loop;
    insert into public.shops (owner_id, slug, shop_name, first_name, promo, bio, color, whatsapp)
    values (u, sl, nm, btrim(p ->> 'firstName'), btrim(coalesce(p ->> 'promo', '')), btrim(coalesce(p ->> 'bio', '')), p ->> 'color', wa);
    perform private.notify_admins('Boutique à valider : ' || nm);
    return;
  end if;
  update public.shops set first_name = btrim(p ->> 'firstName'), promo = btrim(coalesce(p ->> 'promo', '')),
    bio = btrim(coalesce(p ->> 'bio', '')), color = p ->> 'color' where id = s.id;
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

create function public.set_selling(p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
  pid uuid;
begin
  if s.selling = p_on then return; end if;
  update public.shops set selling = p_on where id = s.id;
  if not p_on or s.status <> 'active' then return; end if;
  for pid in select id from public.products where shop_id = s.id loop
    perform private.notify_back(pid);
  end loop;
  -- Les abonnés sont prévenus une fois par jour au plus.
  if s.last_open_notice is distinct from private.today() then
    update public.shops set last_open_notice = private.today() where id = s.id;
    insert into public.notifications (user_id, kind, title, href)
    select f.user_id, 'open', s.shop_name || ' vient d''ouvrir', '/v/' || s.slug from public.follows f where f.shop_id = s.id;
  end if;
end $$;

create function public.set_available(p_product uuid, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  -- Remettre en vente un produit tombé à zéro : la quantité redevient libre.
  update public.products set available = p_on, stock = case when p_on and stock = 0 then null else stock end
  where id = p_product and shop_id = s.id;
  if not found then raise exception 'Produit introuvable'; end if;
  if p_on then perform private.notify_back(p_product); end if;
end $$;

create function public.save_product(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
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
  perform private.notify_back(pid);
  return pid;
end $$;

create function public.delete_product(p_product uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  if exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id
             where i.product_id = p_product and o.status in ('sent', 'accepted', 'ready')) then
    raise exception 'Une commande est en cours sur ce produit';
  end if;
  delete from public.products where id = p_product and shop_id = s.id;
  if not found then raise exception 'Produit introuvable'; end if;
end $$;

-- ───────── Admin ─────────
create function public.admin_state() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d date := private.today();
  wk timestamptz := now() - interval '7 days';
  r jsonb;
begin
  perform private.admin();
  r := jsonb_build_object(
    'visitors', (select count(distinct visitor) from public.visits where day > d - 7),
    'previous', (select count(distinct visitor) from public.visits where day > d - 14 and day <= d - 7),
    'returning', (select count(distinct a.visitor) from public.visits a where a.day > d - 14 and a.day <= d - 7
                  and exists (select 1 from public.visits v where v.visitor = a.visitor and v.day > d - 7)),
    'buyers', (select count(distinct buyer_id) from public.orders where created_at > wk),
    'orders', (select count(*) from public.orders where created_at > wk),
    'done', (select count(*) from public.orders where created_at > wk and status = 'done'),
    'lost', (select count(*) from public.orders where created_at > wk and status in ('declined', 'cancelled')),
    'revenue', (select coalesce(sum(total), 0) from public.orders where created_at > wk and status = 'done'),
    'users', (select count(*) from public.profiles));
  return jsonb_build_object('stats', r,
    'shops', coalesce((select jsonb_agg(private.shop_json(s) || jsonb_build_object('whatsapp', s.whatsapp, 'reason', s.status_reason,
        'products', (select count(*) from public.products p where p.shop_id = s.id),
        'change', (select jsonb_build_object('shopName', c.shop_name, 'whatsapp', c.whatsapp) from public.shop_changes c where c.shop_id = s.id)) order by s.created_at desc)
        from public.shops s), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'reason', t.reason, 'details', t.details, 'shopId', t.shop_id, 'productId', t.product_id,
        'productName', (select name from public.products where id = t.product_id), 'shopName', (select shop_name from public.shops where id = t.shop_id),
        'createdAt', private.ms(t.created_at)) order by t.created_at) from public.reports t where t.open), '[]'),
    'hidden', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'reason', p.hidden_reason,
        'shopName', (select shop_name from public.shops where id = p.shop_id))) from public.products p where p.hidden), '[]'),
    'log', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'action', l.action, 'target', l.target, 'detail', l.detail,
        'createdAt', private.ms(l.created_at)) order by l.id desc) from (select * from public.admin_log order by id desc limit 20) l), '[]'));
end $$;

create function public.admin_shop(p_shop uuid, p_status text, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  why text := btrim(coalesce(p_reason, ''));
  s public.shops;
  o record;
begin
  perform private.admin();
  if p_status not in ('active', 'suspended') then raise exception 'Statut inconnu'; end if;
  if p_status = 'suspended' and char_length(why) < 3 then raise exception 'Donne une raison au vendeur'; end if;
  update public.shops set status = p_status, status_reason = case when p_status = 'suspended' then why end where id = p_shop returning * into s;
  if s.id is null then raise exception 'Boutique introuvable'; end if;
  -- Les acheteurs ne restent pas en attente d'une boutique suspendue.
  if p_status = 'suspended' then
    for o in update public.orders set status = 'declined', reason = 'Boutique suspendue', updated_at = now()
             where shop_id = s.id and status in ('sent', 'accepted', 'ready') returning id, buyer_id loop
      perform private.restock(o.id);
      perform private.notify(o.buyer_id, 'order', s.shop_name || ' : ta commande est annulée', '/commandes');
    end loop;
  end if;
  perform private.notify(s.owner_id, 'shop', case when p_status = 'active' then 'Ta boutique est en ligne' else 'Ta boutique est suspendue : ' || why end, '/vendeur');
  perform private.log(case when p_status = 'active' then 'Boutique validée' else 'Boutique suspendue' end, s.shop_name, why);
end $$;

create function public.admin_change(p_shop uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.shop_changes;
  s public.shops;
begin
  perform private.admin();
  delete from public.shop_changes where shop_id = p_shop returning * into c;
  if c.shop_id is null then raise exception 'Demande introuvable'; end if;
  if p_accept then update public.shops set shop_name = c.shop_name, whatsapp = c.whatsapp where id = p_shop; end if;
  select * into s from public.shops where id = p_shop;
  perform private.notify(s.owner_id, 'shop', 'Ton changement de nom ou de numéro est ' || case when p_accept then 'validé' else 'refusé' end, '/vendeur');
  perform private.log(case when p_accept then 'Changement accepté' else 'Changement refusé' end, s.shop_name, c.shop_name || ' · ' || c.whatsapp);
end $$;

create function public.admin_product(p_product uuid, p_hidden boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  why text := btrim(coalesce(p_reason, ''));
  p public.products;
begin
  perform private.admin();
  if p_hidden and char_length(why) < 3 then raise exception 'Donne une raison au vendeur'; end if;
  update public.products set hidden = p_hidden, hidden_reason = case when p_hidden then why end where id = p_product returning * into p;
  if p.id is null then raise exception 'Produit introuvable'; end if;
  perform private.notify((select owner_id from public.shops where id = p.shop_id), 'shop',
    p.name || case when p_hidden then ' a été masqué : ' || why else ' est de nouveau visible' end, '/vendeur');
  perform private.log(case when p_hidden then 'Produit masqué' else 'Produit remis' end, p.name, why);
end $$;

create function public.admin_close_report(p_report uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.admin();
  update public.reports set open = false where id = p_report;
  perform private.log('Signalement traité', p_report::text);
end $$;

create function public.admin_hide_wish(p_wish uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.admin();
  update public.wishes set hidden = true where id = p_wish;
  perform private.log('Demande masquée', coalesce((select text from public.wishes where id = p_wish), ''));
end $$;

-- ───────── Qui peut appeler quoi ─────────
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.photo_quota_ok() to authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.catalog(text), public.shop_reviews(uuid), public.track(uuid, uuid, text) to anon, authenticated;
grant execute on function
  public.my_state(), public.toggle_follow(uuid), public.toggle_alert(uuid), public.read_notices(bigint), public.add_wish(text, text),
  public.report(uuid, uuid, text, text), public.delete_account(), public.place_order(uuid, jsonb, text, text, text, text),
  public.set_order_status(uuid, text, text), public.add_review(uuid, int, text), public.shop_contact(uuid), public.save_shop(jsonb),
  public.set_selling(boolean), public.set_available(uuid, boolean), public.save_product(jsonb), public.delete_product(uuid),
  public.admin_state(), public.admin_shop(uuid, text, text), public.admin_change(uuid, boolean),
  public.admin_product(uuid, boolean, text), public.admin_close_report(uuid), public.admin_hide_wish(uuid)
  to authenticated;
