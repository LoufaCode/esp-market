-- Les « j'aime » : un par personne et par produit. On montre combien, jamais qui.
create table public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (product_id, user_id)
);
create index likes_user on public.likes (user_id);
alter table public.likes enable row level security;
revoke all on public.likes from public, anon, authenticated;

create function public.toggle_like(p_product uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  delete from public.likes where user_id = u and product_id = p_product;
  if found then return; end if;
  if not exists (select 1 from public.products p join public.shops s on s.id = p.shop_id where p.id = p_product and s.status = 'active' and not p.hidden) then
    raise exception 'Produit introuvable';
  end if;
  if exists (select 1 from public.products p join public.shops s on s.id = p.shop_id where p.id = p_product and s.owner_id = u) then
    raise exception 'C''est ton produit : laisse les autres l''aimer';
  end if;
  if (select count(*) from public.likes where user_id = u) >= 300 then raise exception 'Tu aimes déjà 300 produits. Enlève-en quelques-uns.'; end if;
  insert into public.likes (user_id, product_id) values (u, p_product) on conflict do nothing;
end $$;
revoke all on function public.toggle_like(uuid) from public, anon, authenticated;
grant execute on function public.toggle_like(uuid) to authenticated;

create or replace function private.product_json(p public.products) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'vendorId', p.shop_id, 'name', p.name, 'price', p.price, 'priceFrom', p.price_from, 'video', p.video, 'oldPrice', p.old_price, 'unit', nullif(p.unit, ''),
    'category', p.category, 'images', to_jsonb(p.images), 'description', p.description, 'options', to_jsonb(p.options),
    'available', p.available and coalesce(p.stock, 1) > 0,
    'until', to_char(p.until, 'HH24:MI'), 'stock', p.stock, 'hidden', p.hidden, 'createdAt', private.ms(p.created_at),
    -- Des personnes différentes, et seulement les commandes acceptées par le vendeur.
    'orders', (select count(distinct coalesce(o.buyer_id, o.id)) from public.order_items i join public.orders o on o.id = i.order_id
               where i.product_id = p.id and o.status in ('accepted', 'ready', 'done') and o.created_at > now() - interval '7 days'),
    'waiting', (select count(*) from public.alerts a where a.product_id = p.id),
    'likes', (select count(*) from public.likes l where l.product_id = p.id))
$$;

create or replace function public.my_state() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  s public.shops;
  pr public.profiles;
begin
  select * into pr from public.profiles where id = u;
  if pr.id is null then return null; end if;
  select * into s from public.shops where owner_id = u;
  return jsonb_build_object(
    'user', jsonb_build_object('id', pr.id, 'name', pr.name, 'phone', pr.phone, 'photo', pr.photo, 'admin', pr.role = 'admin', 'blocked', pr.blocked),
    'follows', coalesce((select jsonb_agg(shop_id) from public.follows where user_id = u), '[]'),
    'likes', coalesce((select jsonb_agg(product_id) from public.likes where user_id = u), '[]'),
    'alerts', coalesce((select jsonb_agg(product_id) from public.alerts where user_id = u), '[]'),
    'notices', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'href', n.href, 'productId', n.product_id,
                 'read', n.read_at is not null, 'createdAt', private.ms(n.created_at)) order by n.id desc)
                 from (select * from public.notifications where user_id = u order by id desc limit 30) n), '[]'),
    'orders', coalesce((select jsonb_agg(private.order_json(x.o, false) order by x.created_at desc)
                 from (select o, o.created_at from public.orders o where o.buyer_id = u order by o.created_at desc limit 50) x), '[]'),
    'shop', case when s.id is null then null else private.shop_json(s) || jsonb_build_object(
        'whatsapp', s.whatsapp, 'fullName', s.full_name, 'reason', s.status_reason,
        'change', (select jsonb_build_object('shopName', c.shop_name, 'whatsapp', c.whatsapp) from public.shop_changes c where c.shop_id = s.id),
        'views', (select count(*) from public.product_views v join public.products p on p.id = v.product_id
                  where p.shop_id = s.id and v.day > private.today() - 7),
        'revenue', (select coalesce(sum(total), 0) from public.orders where shop_id = s.id and status = 'done' and created_at > now() - interval '7 days')) end,
    'shopProducts', coalesce((select jsonb_agg(private.product_json(p) order by p.created_at desc) from public.products p where p.shop_id = s.id), '[]'),
    'shopOrders', coalesce((select jsonb_agg(private.order_json(x.o, true) order by x.created_at desc)
                 from (select o, o.created_at from public.orders o where o.shop_id = s.id order by o.created_at desc limit 100) x), '[]'));
end $$;
