-- Photos enregistrées dès qu'on les choisit, et moyens de paiement acceptés par la boutique.
alter table public.shops add column pay text[] not null default '{}' check (pay <@ array['wave', 'om', 'especes']);

create or replace function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'logo', s.logo, 'cover', s.cover,
    'star', s.star_product, 'pay', to_jsonb(s.pay),
    'delivery', case when s.delivers then jsonb_build_object('places', to_jsonb(s.delivery_places), 'when', s.delivery_when, 'fee', s.delivery_fee, 'min', s.delivery_min) end,
    'selling', s.selling, 'reply', private.reply_minutes(s.id), 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    -- Pas de note avant trois personnes : deux amis ne font pas une réputation.
    'rating', (select case when count(*) >= 3 then round(avg(v.rating), 1) end from private.votes(s.id) v),
    'ratings', (select count(*) from private.votes(s.id)),
    -- Au plus une vente comptée par client et par jour.
    'sales', (select count(distinct (coalesce(o.buyer_id, o.id), (o.created_at at time zone 'Africa/Dakar')::date)) from public.orders o where o.shop_id = s.id and o.status = 'done'))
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
  fn text := btrim(regexp_replace(coalesce(p ->> 'fullName', ''), '\s+', ' ', 'g'));
  dv jsonb := nullif(p -> 'delivery', 'null'::jsonb);
  places text[] := private.short_list(p -> 'delivery' -> 'places', 8, 40);
  -- Rangés, sans doublon, et seulement ceux qu'on connaît.
  py text[] := array(select x from unnest(array['wave', 'om', 'especes']) x where p -> 'pay' ? x);
begin
  if dv is not null and cardinality(places) = 0 then raise exception 'Indique au moins un endroit où tu apportes'; end if;
  -- Uniquement une photo de son propre dossier : jamais l'adresse d'un autre site.
  foreach img in array array_remove(array[lg, cv], null) loop
    if img !~ ('^' || u || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo non autorisée'; end if;
  end loop;
  if char_length(nm) not between 2 and 40 then raise exception 'Le nom de la boutique doit faire entre 2 et 40 lettres'; end if;
  -- On doit savoir qui est derrière chaque boutique. Le nom complet ne sort jamais dans le catalogue.
  if char_length(fn) > 80 or fn !~ '\S{2,} \S{2,}' then raise exception 'Écris ton prénom et ton nom de famille'; end if;
  if char_length(btrim(coalesce(p ->> 'promo', ''))) < 2 then raise exception 'Indique ta classe ou ton service'; end if;
  select * into s from public.shops where owner_id = u for update;
  if s.status = 'suspended' then raise exception 'Ta boutique est suspendue'; end if;
  if s.id is null then
    if coalesce(p ->> 'terms', '') <> 'true' then raise exception 'Accepte d''abord les règles des vendeurs'; end if;
    base := coalesce(nullif(btrim(left(replace(private.norm(nm), ' ', '-'), 40), '-'), ''), 'boutique');
    sl := base;
    while exists (select 1 from public.shops where slug = sl) loop
      sl := base || '-' || substr(gen_random_uuid()::text, 1, 4);
    end loop;
    insert into public.shops (owner_id, slug, shop_name, first_name, promo, bio, color, whatsapp, logo, cover, terms_at, full_name, delivers, delivery_places, delivery_when, delivery_fee, delivery_min)
    values (u, sl, nm, btrim(p ->> 'firstName'), btrim(coalesce(p ->> 'promo', '')), btrim(coalesce(p ->> 'bio', '')), p ->> 'color', wa, lg, cv, now(), fn, dv is not null, places,
      btrim(coalesce(dv ->> 'when', '')), coalesce((dv ->> 'fee')::int, 0), coalesce((dv ->> 'min')::int, 0));
    update public.shops set pay = py where owner_id = u;
    perform private.notify_admins('Boutique à valider : ' || nm);
    return;
  end if;
  update public.shops set first_name = btrim(p ->> 'firstName'), promo = btrim(coalesce(p ->> 'promo', '')),
    bio = btrim(coalesce(p ->> 'bio', '')), color = p ->> 'color',
    logo = lg, cover = cv, full_name = fn where id = s.id;
  if p ? 'pay' then update public.shops set pay = py where id = s.id; end if;
  -- Un ancien onglet encore ouvert n'envoie pas ce réglage : on n'y touche pas.
  if p ? 'delivery' then
    update public.shops set delivers = dv is not null,
      delivery_places = case when dv is null then delivery_places else places end,
      delivery_when = case when dv is null then delivery_when else btrim(coalesce(dv ->> 'when', '')) end,
      delivery_fee = case when dv is null then delivery_fee else coalesce((dv ->> 'fee')::int, 0) end,
      delivery_min = case when dv is null then delivery_min else coalesce((dv ->> 'min')::int, 0) end
    where id = s.id;
  end if;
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

create function public.set_pay(p_pay jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  update public.shops set pay = array(select x from unnest(array['wave', 'om', 'especes']) x where p_pay ? x) where id = s.id;
end $$;

-- Le logo ou la couverture seuls : une vieille boutique à qui il manque une information peut quand même changer d'image.
create function public.set_shop_image(p_kind text, p_path text default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  s public.shops;
  pic text := nullif(p_path, '');
begin
  if p_kind not in ('logo', 'cover') then raise exception 'Image inconnue'; end if;
  if pic is not null and pic !~ ('^' || u || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo non autorisée'; end if;
  select * into s from public.shops where owner_id = u for update;
  if s.id is null then raise exception 'Ouvre d''abord ta boutique'; end if;
  if s.status = 'suspended' then raise exception 'Ta boutique est suspendue'; end if;
  if p_kind = 'logo' then update public.shops set logo = pic where id = s.id; else update public.shops set cover = pic where id = s.id; end if;
  if s.status = 'active' and pic is not null then perform private.notify_admins(s.shop_name || ' a changé son image'); end if;
end $$;

create function public.set_photo(p_path text default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  pic text := nullif(p_path, '');
begin
  if pic is not null and pic !~ ('^' || u || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo invalide'; end if;
  update public.profiles set photo = pic where id = u;
end $$;

-- Quand un téléphone n'arrive pas à lire une photo, on note l'étape et le modèle, jamais la photo ni la personne.
create table private.photo_troubles (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  step text, type text, size bigint, info text
);
create function public.photo_trouble(p_step text, p_type text default '', p_size bigint default 0, p_info text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.me();
  if (select count(*) from private.photo_troubles) < 500 then
    insert into private.photo_troubles (step, type, size, info) values (left(p_step, 30), left(p_type, 60), p_size, left(p_info, 400));
  end if;
end $$;

alter table private.photo_troubles enable row level security;
revoke all on private.photo_troubles from public, anon, authenticated;
revoke all on function public.set_pay(jsonb), public.set_shop_image(text, text), public.set_photo(text), public.photo_trouble(text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.set_pay(jsonb), public.set_shop_image(text, text), public.set_photo(text), public.photo_trouble(text, text, bigint, text) to authenticated;
