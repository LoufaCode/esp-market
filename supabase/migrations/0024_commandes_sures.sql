-- Commandes plus sûres : pas de doublon, un prix final qui demande l'accord du client, un lieu de remise qui existe.
-- Additive : les commandes, prix et boutiques existants ne changent pas. Un ancien onglet encore ouvert continue de marcher.
-- Retour arrière : supabase/retour/0024_retour.sql.
alter table public.orders
  add column client_key uuid,
  -- Prix final proposé par le vendeur, en attente de la réponse du client.
  add column proposed_total int check (proposed_total between 5 and 10000000),
  add column proposed_note text check (char_length(proposed_note) <= 200),
  -- Le total de départ, gardé quand le client a accepté un autre prix.
  add column first_total int,
  add column price_ok_at timestamptz;
create unique index orders_once on public.orders (buyer_id, client_key) where client_key is not null;
-- Figés à la commande, comme le nom et le prix.
alter table public.order_items
  add column price_from boolean not null default false,
  add column unit text not null default '';
update public.order_items set price_from = true where name like '%, prix de départ';

create or replace function private.order_json(o public.orders, p_seller boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'code', o.code, 'status', o.status, 'total', o.total, 'pickup', o.pickup, 'delivery', o.delivery, 'fee', o.fee, 'note', o.note, 'reason', o.reason,
    -- « quote » : au moins un prix de départ, donc un total minimum tant que le prix final n'est pas accepté.
    'quote', exists (select 1 from public.order_items q where q.order_id = o.id and q.price_from),
    'proposed', o.proposed_total, 'proposedNote', o.proposed_note, 'firstTotal', o.first_total,
    'createdAt', private.ms(o.created_at), 'vendorId', o.shop_id,
    'shopName', (select shop_name from public.shops where id = o.shop_id),
    'buyerName', o.buyer_name,
    -- La photo du client : le vendeur de sa commande la voit, pas les autres.
    'buyerPhoto', case when p_seller then (select b.photo from public.profiles b where b.id = o.buyer_id and not b.blocked) end,
    -- Chacun voit le numéro de l'autre, et personne d'autre.
    'phone', case when p_seller then o.buyer_phone else (select whatsapp from public.shops where id = o.shop_id) end,
    'rating', (select rating from public.reviews where order_id = o.id),
    'items', (select jsonb_agg(jsonb_build_object('productId', i.product_id, 'name', i.name, 'price', i.price, 'qty', i.qty, 'priceFrom', i.price_from, 'unit', nullif(i.unit, ''),
                'image', (select p.images[1] from public.products p where p.id = i.product_id)) order by i.position)
              from public.order_items i where i.order_id = o.id))
$$;


drop function public.place_order(uuid, jsonb, text, text, text, text, boolean, int);
create function public.place_order(p_shop uuid, p_items jsonb, p_name text, p_phone text, p_pickup text default '', p_note text default '', p_delivery boolean default false, p_total int default null, p_key uuid default null)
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
  -- Verrou par acheteur : deux clics rapides ne contournent pas les limites.
  perform 1 from public.profiles where id = u for update;
  -- Le même envoi reçu deux fois (double clic, réseau qui coupe) : on rend la première commande, on n'en crée pas une autre.
  if p_key is not null then
    select * into o from public.orders where buyer_id = u and client_key = p_key;
    if o.id is not null then return private.order_json(o, false); end if;
  end if;
  if char_length(nm) < 2 or char_length(nm) > 60 then raise exception 'Indique ton prénom'; end if;
  select * into s from public.shops where id = p_shop and status = 'active';
  if s.id is null then raise exception 'Cette boutique n''est plus en ligne'; end if;
  if s.owner_id = u then raise exception 'Tu ne peux pas commander dans ta propre boutique'; end if;
  if ph = s.whatsapp then raise exception 'C''est le numéro du vendeur. Mets le tien'; end if;
  if p_delivery then
    if not s.delivers then raise exception '% n''apporte plus les commandes. Choisis un rendez-vous', s.shop_name; end if;
    if char_length(btrim(coalesce(p_pickup, ''))) < 3 then raise exception 'Indique où on te l''apporte'; end if;
    if not exists (select 1 from unnest(s.delivery_places) x where btrim(p_pickup) = x or btrim(p_pickup) like replace(replace(x, '%', '\%'), '_', '\_') || ',%') then
      raise exception '% n''apporte pas à cet endroit. Choisis dans la liste', s.shop_name;
    end if;
    dfee := s.delivery_fee;
  end if;
  if (select count(*) from public.orders where buyer_id = u and status = 'sent') >= 5 then
    raise exception 'Tu as déjà 5 commandes sans réponse';
  end if;
  if (select count(*) from public.orders where buyer_id = u and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Trop de commandes aujourd''hui';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'Choisis au moins un produit';
  end if;

  insert into public.orders (code, buyer_id, shop_id, buyer_name, buyer_phone, pickup, note, delivery, fee, total, client_key)
  values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)), u, s.id, nm, ph,
          btrim(coalesce(p_pickup, '')), btrim(coalesce(p_note, '')), p_delivery, dfee, 1, p_key)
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
    insert into public.order_items (order_id, position, product_id, price_from, unit, name, price, qty) values (o.id, n, p.id, p.price_from, p.unit, p.name || coalesce(' (' || it.opt || ')', '') || case when p.price_from then ', prix de départ' else '' end, p.price, it.qty);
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
revoke all on function public.place_order(uuid, jsonb, text, text, text, text, boolean, int, uuid) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, text, text, text, text, boolean, int, uuid) to authenticated;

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
  if p_status = 'accepted' and o.proposed_total is not null then raise exception 'Le client n''a pas encore répondu à ton prix'; end if;
  update public.orders set status = p_status, reason = nullif(btrim(coalesce(p_reason, '')), ''), proposed_total = null, proposed_note = null, updated_at = now() where id = o.id;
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

-- Prix de départ : le vendeur propose le prix final, rien n'est engagé tant que le client n'a pas dit oui.
create function public.propose_price(p_order uuid, p_total int, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
  o public.orders;
begin
  select * into o from public.orders where id = p_order and shop_id = s.id for update;
  if o.id is null then raise exception 'Commande introuvable'; end if;
  if o.status <> 'sent' then raise exception 'La commande a déjà changé. Recharge la page'; end if;
  if not exists (select 1 from public.order_items where order_id = o.id and price_from) then
    raise exception 'Le prix de cette commande est fixe';
  end if;
  if p_total is null or p_total not between 5 and 10000000 then raise exception 'Indique un prix en FCFA, au moins 5'; end if;
  if p_total is not distinct from o.proposed_total then return; end if;
  update public.orders set proposed_total = p_total, proposed_note = nullif(left(btrim(coalesce(p_note, '')), 200), ''), updated_at = now() where id = o.id;
  perform private.notify(o.buyer_id, 'order', s.shop_name || ' te propose un prix final : réponds-lui', '/commandes');
end $$;

-- p_total : le prix que le client a sous les yeux. S'il vient de changer, on ne l'engage pas sur un autre.
create function public.answer_price(p_order uuid, p_ok boolean, p_total int) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  o public.orders;
begin
  select * into o from public.orders where id = p_order and buyer_id = u for update;
  if o.id is null then raise exception 'Commande introuvable'; end if;
  if o.status <> 'sent' or o.proposed_total is null then raise exception 'La commande a déjà changé. Recharge la page'; end if;
  if p_ok is null or p_total is distinct from o.proposed_total then raise exception 'Le prix proposé vient de changer. Regarde-le avant de répondre'; end if;
  if p_ok then
    update public.orders set first_total = total, total = proposed_total, price_ok_at = now(), proposed_total = null, status = 'accepted', updated_at = now() where id = o.id;
  else
    update public.orders set status = 'cancelled', reason = 'Prix final refusé', proposed_total = null, updated_at = now() where id = o.id;
    perform private.restock(o.id);
  end if;
  perform private.notify((select owner_id from public.shops where id = o.shop_id), 'order',
    o.buyer_name || case when p_ok then ' accepte ton prix : tu peux commencer' else ' refuse ton prix, la commande est annulée' end, '/vendeur');
end $$;
revoke all on function public.propose_price(uuid, int, text), public.answer_price(uuid, boolean, int) from public, anon, authenticated;
grant execute on function public.propose_price(uuid, int, text), public.answer_price(uuid, boolean, int) to authenticated;

create or replace function public.report(p_shop uuid, p_product uuid, p_reason text, p_details text) returns void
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
  if p_reason is null or p_reason not in ('arnaque', 'interdit', 'faux', 'prix', 'autre') then raise exception 'Choisis un motif'; end if;
  -- Un double envoi, ou le même problème encore ouvert : l'équipe l'a déjà.
  if exists (select 1 from public.reports where reporter_id = u and shop_id = p_shop and product_id is not distinct from p_product and reason = p_reason and open and created_at > now() - interval '1 day') then
    raise exception 'Tu l''as déjà signalé, on regarde ça';
  end if;
  insert into public.reports (reporter_id, shop_id, product_id, reason, details)
  values (u, p_shop, p_product, p_reason, btrim(coalesce(p_details, '')));
  perform private.notify_admins('Nouveau signalement');
end $$;
