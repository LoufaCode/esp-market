-- Le lien du groupe WhatsApp : lu par /whatsapp, changé par un admin s'il est réinitialisé.
-- Il n'est pas écrit dans le code, qui est public.
create function public.group_link() returns text language sql stable security definer set search_path = '' as $$
  select value from private.config where key = 'group_link'
$$;

create function public.admin_group_link(p_link text) returns void language plpgsql security definer set search_path = '' as $$
declare
  link text := split_part(btrim(p_link), '?', 1);
begin
  perform private.admin();
  if link !~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]{15,40}$' then
    raise exception 'Colle le lien du groupe, il commence par https://chat.whatsapp.com/';
  end if;
  insert into private.config values ('group_link', link) on conflict (key) do update set value = excluded.value;
end $$;

revoke all on function public.group_link(), public.admin_group_link(text) from public, anon, authenticated;
grant execute on function public.group_link() to anon, authenticated;
grant execute on function public.admin_group_link(text) to authenticated;
