-- Vidéo d'un produit : seulement une adresse TikTok, YouTube ou Instagram. Rien n'est stocké chez nous.
alter table public.products add column if not exists video text;
alter table public.products drop constraint if exists products_video_check;
alter table public.products add constraint products_video_check check (video is null or video ~
  '^https://www\.(tiktok\.com/@[A-Za-z0-9_.-]{1,30}/video/[0-9]{10,25}|youtube\.com/(shorts/|watch\?v=)[A-Za-z0-9_-]{11}|instagram\.com/reel/[A-Za-z0-9_-]{5,30}/)$');

create or replace function private.product_json(p public.products) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'vendorId', p.shop_id, 'name', p.name, 'price', p.price, 'priceFrom', p.price_from, 'video', p.video, 'oldPrice', p.old_price, 'unit', nullif(p.unit, ''),
    'category', p.category, 'images', to_jsonb(p.images), 'description', p.description, 'options', to_jsonb(p.options),
    'available', p.available and coalesce(p.stock, 1) > 0,
    'until', to_char(p.until, 'HH24:MI'), 'stock', p.stock, 'hidden', p.hidden, 'createdAt', private.ms(p.created_at),
    -- Des personnes différentes, et seulement les commandes acceptées par le vendeur.
    'orders', (select count(distinct coalesce(o.buyer_id, o.id)) from public.order_items i join public.orders o on o.id = i.order_id
               where i.product_id = p.id and o.status in ('accepted', 'ready', 'done') and o.created_at > now() - interval '7 days'),
    'waiting', (select count(*) from public.alerts a where a.product_id = p.id))
$$;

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
  if p ? 'video' then update public.products set video = nullif(btrim(p ->> 'video'), '') where id = pid; end if;
  perform private.notify_back(pid);
  return pid;
end $$;
