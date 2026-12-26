-- La liste de tous les comptes pour l'admin, et un verrou sur le rôle d'admin.

-- Un admin se nomme à la main dans Supabase, jamais depuis le site, même si une fonction future avait une faille.
create function private.lock_role() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.role <> 'user' then raise exception 'Un compte ne naît pas admin'; end if;
  elsif new.role is distinct from old.role then
    if auth.uid() is not null or session_user = 'authenticator' then raise exception 'Le rôle ne se change pas depuis le site'; end if;
    -- Les admins déjà en place sont prévenus.
    if new.role = 'admin' then perform private.notify_admins('Nouvel admin : ' || coalesce(nullif(new.name, ''), 'sans nom')); end if;
  end if;
  return new;
end $$;
create trigger lock_role before insert or update of role on public.profiles for each row execute function private.lock_role();

-- La photo de profil n'y est pas : l'admin n'en a pas besoin pour gérer les comptes.
create function public.admin_accounts() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin();
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', x.id, 'name', x.name, 'email', x.email, 'phone', coalesce(x.phone, s.whatsapp), 'admin', x.role = 'admin', 'blocked', x.blocked,
      'createdAt', private.ms(x.created_at), 'seenAt', private.ms(x.seen),
      'orders', (select count(*) from public.orders o where o.buyer_id = x.id),
      'done', (select count(*) from public.orders o where o.buyer_id = x.id and o.status = 'done'),
      'shop', case when s.id is not null then jsonb_build_object('name', s.shop_name, 'slug', s.slug, 'status', s.status) end) order by x.created_at desc)
    from (select p.*, to_jsonb(au) ->> 'email' as email, (to_jsonb(au) ->> 'last_sign_in_at')::timestamptz as seen
          from public.profiles p join auth.users au on au.id = p.id order by p.created_at desc limit 5000) x
    left join public.shops s on s.owner_id = x.id), '[]');
end $$;

revoke all on function private.lock_role() from public, anon, authenticated;
revoke all on function public.admin_accounts() from public, anon, authenticated;
grant execute on function public.admin_accounts() to authenticated;
