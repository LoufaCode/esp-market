-- La suspension d'une boutique bloque ses produits, pas la photo de profil de la personne : trois envois par jour au plus.
create or replace function private.photo_quota_ok() returns boolean language sql stable security definer set search_path = '' as $$
  with m as (select count(*) n, count(*) filter (where created_at > now() - interval '1 day') d
             from storage.objects where bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text),
       s as (select status from public.shops where owner_id = auth.uid())
  select exists (select 1 from public.profiles where id = auth.uid() and not blocked)
    and (select case (select status from s) when 'active' then n < 100 when 'pending' then n < 40 when 'suspended' then n < 100 and d < 3 else n < 10 end from m)
$$;
