-- Contre les abus : faux avis, faux clients, base remplie par un robot. À lancer après 0005.

-- ───────── Avis ─────────
alter table public.reviews
  add column reply text check (char_length(reply) <= 300),
  add column reported boolean not null default false;

-- Une personne = une voix par boutique (son dernier avis), même avec dix commandes.
-- Un compte supprimé ne vote plus : sinon on recrée le même compte pour voter encore.
create function private.votes(p_shop uuid) returns table (rating int) language sql stable security definer set search_path = '' as $$
  select distinct on (r.buyer_id) r.rating from public.reviews r
  where r.shop_id = p_shop and not r.hidden and r.buyer_id is not null order by r.buyer_id, r.created_at desc
$$;

create or replace function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'logo', s.logo, 'cover', s.cover,
    'delivery', case when s.delivers then jsonb_build_object('places', to_jsonb(s.delivery_places), 'when', s.delivery_when, 'fee', s.delivery_fee, 'min', s.delivery_min) end,
    'selling', s.selling, 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    -- Pas de note avant trois personnes : deux amis ne font pas une réputation.
    'rating', (select case when count(*) >= 3 then round(avg(v.rating), 1) end from private.votes(s.id) v),
    'ratings', (select count(*) from private.votes(s.id)),
    -- Au plus une vente comptée par client et par jour.
    'sales', (select count(distinct (coalesce(o.buyer_id, o.id), (o.created_at at time zone 'Africa/Dakar')::date)) from public.orders o where o.shop_id = s.id and o.status = 'done'))
$$;

create or replace function private.product_json(p public.products) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'vendorId', p.shop_id, 'name', p.name, 'price', p.price, 'priceFrom', p.price_from, 'oldPrice', p.old_price, 'unit', nullif(p.unit, ''),
    'category', p.category, 'images', to_jsonb(p.images), 'description', p.description, 'options', to_jsonb(p.options),
    'available', p.available and coalesce(p.stock, 1) > 0,
    'until', to_char(p.until, 'HH24:MI'), 'stock', p.stock, 'hidden', p.hidden, 'createdAt', private.ms(p.created_at),
    -- Des personnes différentes, et seulement les commandes acceptées par le vendeur.
    'orders', (select count(distinct coalesce(o.buyer_id, o.id)) from public.order_items i join public.orders o on o.id = i.order_id
               where i.product_id = p.id and o.status in ('accepted', 'ready', 'done') and o.created_at > now() - interval '7 days'),
    'waiting', (select count(*) from public.alerts a where a.product_id = p.id))
$$;

create or replace function public.shop_reviews(p_shop uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.order_id, 'author', r.author, 'rating', r.rating, 'comment', r.comment, 'reply', r.reply,
    'createdAt', private.ms(r.created_at)) order by r.created_at desc), '[]')
  from (select r.* from public.reviews r join public.shops s on s.id = r.shop_id
        where r.shop_id = p_shop and s.status = 'active' and not r.hidden order by r.created_at desc limit 30) r
$$;

create or replace function public.add_review(p_order uuid, p_rating int, p_comment text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  o public.orders;
begin
  select * into o from public.orders where id = p_order and buyer_id = u and status = 'done';
  if o.id is null then raise exception 'Tu pourras donner ton avis une fois la commande récupérée'; end if;
  if o.updated_at < now() - interval '30 days' then raise exception 'C''est trop tard : un avis se donne dans les 30 jours'; end if;
  insert into public.reviews (order_id, shop_id, buyer_id, author, rating, comment)
  values (o.id, o.shop_id, u, split_part(o.buyer_name, ' ', 1), p_rating, btrim(coalesce(p_comment, '')))
  on conflict (order_id) do update set rating = excluded.rating, comment = excluded.comment;
  perform private.notify((select owner_id from public.shops where id = o.shop_id), 'review', 'Nouvel avis : ' || p_rating || ' sur 5', '/vendeur/avis');
end $$;

-- Le vendeur lit tout, répond en public, et peut demander une vérification. Il ne peut rien effacer.
create function public.shop_inbox() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.order_id, 'author', r.author, 'rating', r.rating, 'comment', r.comment, 'reply', r.reply,
    'reported', r.reported, 'hidden', r.hidden, 'code', r.code, 'createdAt', private.ms(r.created_at)) order by r.created_at desc)
    from (select r.*, o.code from public.reviews r join public.orders o on o.id = r.order_id where r.shop_id = s.id order by r.created_at desc limit 60) r), '[]');
end $$;

create function public.answer_review(p_order uuid, p_reply text default null, p_report boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
  r public.reviews;
begin
  select * into r from public.reviews where order_id = p_order and shop_id = s.id for update;
  if r.order_id is null then raise exception 'Avis introuvable'; end if;
  if p_report then
    update public.reviews set reported = true where order_id = p_order;
    perform private.notify_admins(s.shop_name || ' conteste un avis');
    return;
  end if;
  update public.reviews set reply = nullif(btrim(coalesce(p_reply, '')), '') where order_id = p_order;
  if r.reply is null then perform private.notify(r.buyer_id, 'review', s.shop_name || ' a répondu à ton avis', '/v/' || s.slug); end if;
end $$;

-- ───────── Faux clients ─────────
create table public.buyer_reports (
  order_id uuid primary key references public.orders (id) on delete cascade,
  details text not null check (char_length(btrim(details)) between 3 and 300),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.buyer_reports enable row level security;
revoke all on public.buyer_reports from anon, authenticated;

create function public.report_buyer(p_order uuid, p_details text) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  if not exists (select 1 from public.orders where id = p_order and shop_id = s.id and buyer_id is not null) then raise exception 'Commande introuvable'; end if;
  if char_length(btrim(coalesce(p_details, ''))) < 3 then raise exception 'Explique en quelques mots'; end if;
  insert into public.buyer_reports (order_id, details) values (p_order, btrim(p_details)) on conflict do nothing;
  perform private.notify_admins('Client signalé');
end $$;

create or replace function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  if exists (select 1 from public.orders where status in ('sent', 'accepted', 'ready')
             and (buyer_id = u or shop_id in (select id from public.shops where owner_id = u))) then
    raise exception 'Termine ou annule d''abord tes commandes en cours';
  end if;
  -- Sinon il suffirait de supprimer son compte et de revenir comme si de rien n'était.
  if exists (select 1 from public.shops where owner_id = u and status = 'suspended')
     or exists (select 1 from public.buyer_reports b join public.orders o on o.id = b.order_id where o.buyer_id = u and b.open) then
    raise exception 'Un signalement est en cours. Écris-nous pour supprimer ton compte';
  end if;
  update public.orders set buyer_name = 'Compte supprimé', buyer_phone = '', note = '', pickup = '' where buyer_id = u;
  update public.reviews set author = 'Étudiant' where buyer_id = u;
  delete from auth.users where id = u;
end $$;

-- ───────── Côté admin ─────────
create function public.admin_abuse() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin();
  return jsonb_build_object(
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('id', r.order_id, 'author', r.author, 'rating', r.rating, 'comment', r.comment, 'reply', r.reply,
        'reported', r.reported, 'hidden', r.hidden, 'userId', r.buyer_id, 'shopName', r.shop_name, 'slug', r.slug, 'createdAt', private.ms(r.created_at),
        -- Des indices, pas des preuves : c'est l'admin qui décide.
        'signs', to_jsonb(array_remove(array[
          case when r.buyer_phone = r.whatsapp then 'même numéro que le vendeur' end,
          case when r.twins > 0 then 'même numéro qu''un autre compte' end,
          case when r.born > r.ordered - interval '1 day' then 'compte créé le jour de la commande' end,
          case when r.ended < r.ordered + interval '5 minutes' then 'commande bouclée en moins de 5 minutes' end], null)))
        order by r.reported desc, r.created_at desc) from (
          select v.*, s.shop_name, s.slug, s.whatsapp, o.buyer_phone, o.created_at as ordered, o.updated_at as ended, p.created_at as born,
            (select count(distinct x.buyer_id) from public.orders x where x.buyer_phone = o.buyer_phone and x.buyer_phone <> '' and x.buyer_id <> o.buyer_id) as twins
          from public.reviews v join public.shops s on s.id = v.shop_id join public.orders o on o.id = v.order_id left join public.profiles p on p.id = v.buyer_id
          order by v.reported desc, v.created_at desc limit 60) r), '[]'),
    'buyers', coalesce((select jsonb_agg(jsonb_build_object('id', b.order_id, 'userId', o.buyer_id, 'name', o.buyer_name, 'phone', o.buyer_phone, 'details', b.details,
        'shopName', s.shop_name, 'code', o.code, 'createdAt', private.ms(b.created_at),
        'times', (select count(*) from public.buyer_reports c join public.orders x on x.id = c.order_id where x.buyer_id = o.buyer_id)) order by b.created_at)
      from public.buyer_reports b join public.orders o on o.id = b.order_id join public.shops s on s.id = o.shop_id where b.open), '[]'),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone) order by p.name) from public.profiles p where p.blocked), '[]'));
end $$;

create function public.admin_review(p_order uuid, p_hidden boolean) returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.reviews;
begin
  perform private.admin();
  update public.reviews set hidden = p_hidden, reported = false where order_id = p_order returning * into r;
  if r.order_id is null then raise exception 'Avis introuvable'; end if;
  perform private.log(case when p_hidden then 'Avis masqué' else 'Avis gardé' end, r.author, r.comment);
end $$;

create function public.admin_close_buyer(p_order uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.admin();
  update public.buyer_reports set open = false where order_id = p_order;
  perform private.log('Client gardé', p_order::text);
end $$;

-- Bloquer quelqu'un arrête tout : commandes en cours, boutique, avis.
create function public.admin_block(p_user uuid, p_blocked boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  why text := btrim(coalesce(p_reason, ''));
  pr public.profiles;
  o record;
  sid uuid;
begin
  perform private.admin();
  select * into pr from public.profiles where id = p_user for update;
  if pr.id is null then raise exception 'Compte introuvable'; end if;
  if pr.role = 'admin' then raise exception 'Un admin ne se bloque pas d''ici'; end if;
  if p_blocked and char_length(why) < 3 then raise exception 'Donne une raison'; end if;
  update public.profiles set blocked = p_blocked where id = p_user;
  if p_blocked then
    for o in update public.orders set status = 'cancelled', reason = 'Compte bloqué', updated_at = now()
             where buyer_id = p_user and status in ('sent', 'accepted', 'ready') returning id, shop_id, code loop
      perform private.restock(o.id);
      perform private.notify((select owner_id from public.shops where id = o.shop_id), 'order', 'Commande n° ' || o.code || ' annulée : compte bloqué', '/vendeur');
    end loop;
    update public.reviews set hidden = true where buyer_id = p_user;
    update public.buyer_reports b set open = false from public.orders x where x.id = b.order_id and x.buyer_id = p_user;
    select id into sid from public.shops where owner_id = p_user and status <> 'suspended';
    if sid is not null then perform public.admin_shop(sid, 'suspended', why); end if;
  end if;
  perform private.log(case when p_blocked then 'Compte bloqué' else 'Compte débloqué' end, pr.name, why);
end $$;

-- ───────── Robots ─────────
-- Le même message n'est pas répété à l'admin tant que le premier n'est pas lu.
create or replace function private.notify_admins(p_title text) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, href)
  select p.id, 'admin', p_title, '/admin' from public.profiles p where p.role = 'admin'
    and not exists (select 1 from public.notifications n where n.user_id = p.id and n.title = p_title and n.read_at is null and n.created_at > now() - interval '6 hours')
$$;

-- Le compteur est ouvert à tous : il a donc un plafond, et il fait le ménage une fois par jour.
create index product_views_day on public.product_views (day);
create or replace function public.track(p_visitor uuid, p_product uuid default null, p_campus text default 'esp') returns void
language plpgsql security definer set search_path = '' as $$
declare
  d date := private.today();
  n int;
begin
  if p_visitor is null or not exists (select 1 from public.campuses where id = p_campus) then return; end if;
  select count(*) into n from public.visits where day = d;
  if n = 0 then
    delete from public.visits where day < d - 90;
    delete from public.product_views where day < d - 90;
    delete from public.contact_reads where day < d - 30;
    delete from public.notifications where created_at < now() - interval '90 days';
  end if;
  if n < 5000 then insert into public.visits (campus_id, visitor) values (p_campus, p_visitor) on conflict do nothing; end if;
  if p_product is null or not exists (select 1 from public.visits where day = d and campus_id = p_campus and visitor = p_visitor) then return; end if;
  -- Un vendeur qui regarde son propre produit ne compte pas.
  if (select count(*) from public.product_views where day = d) < 20000 and exists (select 1 from public.products p join public.shops s on s.id = p.shop_id
     where p.id = p_product and s.owner_id is distinct from auth.uid()) then
    insert into public.product_views (product_id, visitor) values (p_product, p_visitor) on conflict do nothing;
  end if;
end $$;

-- Un compte bloqué n'envoie plus de photos.
create or replace function private.photo_quota_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not blocked)
    and (select count(*) < 100 from storage.objects where bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text)
$$;

revoke all on function private.votes(uuid) from public, anon, authenticated;
revoke all on function public.shop_inbox(), public.answer_review(uuid, text, boolean), public.report_buyer(uuid, text), public.admin_abuse(),
  public.admin_review(uuid, boolean), public.admin_close_buyer(uuid), public.admin_block(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.shop_inbox(), public.answer_review(uuid, text, boolean), public.report_buyer(uuid, text), public.admin_abuse(),
  public.admin_review(uuid, boolean), public.admin_close_buyer(uuid), public.admin_block(uuid, boolean, text) to authenticated;
