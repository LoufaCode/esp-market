-- Logo et photo de couverture des boutiques, et trace de l'acceptation des règles des vendeurs.
alter table public.shops
  add column logo text check (char_length(logo) <= 120),
  add column cover text check (char_length(cover) <= 120),
  add column terms_at timestamptz;

create or replace function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'logo', s.logo, 'cover', s.cover, 'selling', s.selling, 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    'rating', (select round(avg(r.rating), 1) from public.reviews r where r.shop_id = s.id and not r.hidden),
    'ratings', (select count(*) from public.reviews r where r.shop_id = s.id and not r.hidden),
    'sales', (select count(*) from public.orders o where o.shop_id = s.id and o.status = 'done'))
$$;

create or replace function public.save_shop(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  s public.shops;
  nm text := btrim(coalesce(p ->> 'shopName', ''));
  wa text := private.clean_phone(p ->> 'whatsapp');
  base text;
  sl text;
  lg text := nullif(p ->> 'logo', '');
  cv text := nullif(p ->> 'cover', '');
  img text;
begin
  -- Uniquement une photo de son propre dossier : jamais l'adresse d'un autre site.
  foreach img in array array_remove(array[lg, cv], null) loop
    if img !~ ('^' || u || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo non autorisée'; end if;
  end loop;
  if char_length(nm) not between 2 and 40 then raise exception 'Le nom de la boutique doit faire entre 2 et 40 lettres'; end if;
  select * into s from public.shops where owner_id = u for update;
  if s.status = 'suspended' then raise exception 'Ta boutique est suspendue'; end if;
  if s.id is null then
    if coalesce(p ->> 'terms', '') <> 'true' then raise exception 'Accepte d''abord les règles des vendeurs'; end if;
    base := coalesce(nullif(btrim(left(replace(private.norm(nm), ' ', '-'), 40), '-'), ''), 'boutique');
    sl := base;
    while exists (select 1 from public.shops where slug = sl) loop
      sl := base || '-' || substr(gen_random_uuid()::text, 1, 4);
    end loop;
    insert into public.shops (owner_id, slug, shop_name, first_name, promo, bio, color, whatsapp, logo, cover, terms_at)
    values (u, sl, nm, btrim(p ->> 'firstName'), btrim(coalesce(p ->> 'promo', '')), btrim(coalesce(p ->> 'bio', '')), p ->> 'color', wa, lg, cv, now());
    perform private.notify_admins('Boutique à valider : ' || nm);
    return;
  end if;
  update public.shops set first_name = btrim(p ->> 'firstName'), promo = btrim(coalesce(p ->> 'promo', '')),
    bio = btrim(coalesce(p ->> 'bio', '')), color = p ->> 'color',
    logo = lg, cover = cv where id = s.id;
  -- L'image est visible tout de suite : l'admin est prévenu pour y jeter un œil.
  if s.status = 'active' and ((lg is not null and lg is distinct from s.logo) or (cv is not null and cv is distinct from s.cover)) then
    perform private.notify_admins(s.shop_name || ' a changé son image');
  end if;
  if s.status = 'pending' then
    update public.shops set shop_name = nm, whatsapp = wa where id = s.id;
  elsif nm <> s.shop_name or wa <> s.whatsapp then
    insert into public.shop_changes (shop_id, shop_name, whatsapp) values (s.id, nm, wa)
    on conflict (shop_id) do update set shop_name = excluded.shop_name, whatsapp = excluded.whatsapp, requested_at = now();
    perform private.notify_admins(s.shop_name || ' veut changer de nom ou de numéro');
  else
    delete from public.shop_changes where shop_id = s.id;
  end if;
end $$;
