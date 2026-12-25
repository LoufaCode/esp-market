-- Remet shop_contact, retirée par 0009 : le numéro d'une boutique en ligne, pour un compte connecté, 20 boutiques par jour au plus.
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
revoke all on function public.shop_contact(uuid) from public, anon, authenticated;
grant execute on function public.shop_contact(uuid) to authenticated;
