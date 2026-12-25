-- Faux avis : une seule voix par personne ET par numéro de téléphone.
-- Ouvrir plusieurs comptes Google ne suffit plus : chaque commande porte un numéro, et un même numéro
-- ne compte qu'une fois dans la note d'une boutique (son avis le plus récent).
-- L'avis reste lisible ; seule la note en tient compte. Les autres indices restent pour l'admin (admin_abuse).
create or replace function private.votes(p_shop uuid) returns table (rating int) language sql stable security definer set search_path = '' as $$
  select distinct on (x.phone) x.rating from (
    select distinct on (r.buyer_id) r.rating, o.buyer_phone as phone, r.created_at
    from public.reviews r join public.orders o on o.id = r.order_id
    where r.shop_id = p_shop and not r.hidden and r.buyer_id is not null
    order by r.buyer_id, r.created_at desc
  ) x
  order by x.phone, x.created_at desc
$$;
revoke all on function private.votes(uuid) from public, anon, authenticated;
