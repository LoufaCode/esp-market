-- Le produit phare : un seul par boutique, choisi par le vendeur. C'est lui qui passe en premier.
alter table public.shops add column star_product uuid references public.products (id) on delete set null;

create function public.set_star(p_product uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  if p_product is not null and not exists (select 1 from public.products where id = p_product and shop_id = s.id) then
    raise exception 'Produit introuvable';
  end if;
  update public.shops set star_product = p_product where id = s.id;
end $$;
revoke all on function public.set_star(uuid) from public, anon, authenticated;
grant execute on function public.set_star(uuid) to authenticated;

create or replace function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'logo', s.logo, 'cover', s.cover,
    'star', s.star_product,
    'delivery', case when s.delivers then jsonb_build_object('places', to_jsonb(s.delivery_places), 'when', s.delivery_when, 'fee', s.delivery_fee, 'min', s.delivery_min) end,
    'selling', s.selling, 'reply', private.reply_minutes(s.id), 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    -- Pas de note avant trois personnes : deux amis ne font pas une réputation.
    'rating', (select case when count(*) >= 3 then round(avg(v.rating), 1) end from private.votes(s.id) v),
    'ratings', (select count(*) from private.votes(s.id)),
    -- Au plus une vente comptée par client et par jour.
    'sales', (select count(distinct (coalesce(o.buyer_id, o.id), (o.created_at at time zone 'Africa/Dakar')::date)) from public.orders o where o.shop_id = s.id and o.status = 'done'))
$$;
