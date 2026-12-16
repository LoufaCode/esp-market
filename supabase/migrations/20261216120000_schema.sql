-- ESP Market : schéma initial (remplace le stockage navigateur du prototype).
-- Principes : toute écriture est contrôlée par la base (RLS + déclencheurs de garde),
-- jamais seulement par l'interface. Les actions d'administration passent par des
-- fonctions qui vérifient le rôle et écrivent dans le journal.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ───────────────────────── Utilitaires ─────────────────────────

create or replace function public.norm(t text) returns text
language sql immutable parallel safe
set search_path = ''
as $$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))) $$;

-- Vrai pour la clé secrète du serveur ou une connexion directe (migrations, données de démo).
-- Jamais vrai pour une requête d'un navigateur (rôle anon ou authenticated).
create or replace function public.is_trusted() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', 'direct')
         in ('service_role', 'direct')
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ───────────────────────── Paramètres de la plateforme ─────────────────────────

create table public.settings (
  id boolean primary key default true check (id),
  -- Domaines e-mail qui valent preuve d'appartenance (à confirmer avec l'ESP, vide par défaut).
  allowed_email_domains text[] not null default '{}',
  -- Une boutique doit être validée (e-mail institutionnel ou admin) avant d'être visible.
  require_shop_approval boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.settings default values;

-- ───────────────────────── Profils ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  esp_verified boolean not null default false,
  -- Ce que l'étudiant fournit pour une vérification manuelle (promo, filière…).
  verification_note text check (char_length(verification_note) <= 300),
  verification_requested_at timestamptz,
  suspended_reason text check (char_length(suspended_reason) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  )
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
$$;

-- Création automatique du profil à l'inscription.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  domains text[];
begin
  select allowed_email_domains into domains from public.settings;
  insert into public.profiles (id, email, esp_verified)
  values (
    new.id,
    lower(new.email),
    coalesce(lower(split_part(new.email, '@', 2)) = any (domains), false)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Journal d'administration ─────────────────────────

create table public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index admin_actions_created_idx on public.admin_actions (created_at desc);

create or replace function public.log_admin(p_action text, p_type text, p_id text, p_details jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_actions (admin_id, action, target_type, target_id, details)
  values (auth.uid(), p_action, p_type, p_id, coalesce(p_details, '{}'))
$$;
revoke all on function public.log_admin(text, text, text, jsonb) from public, anon, authenticated;

-- ───────────────────────── Limitation de débit ─────────────────────────

create table public.rate_events (
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_events_key_idx on public.rate_events (key, created_at desc);

-- Renvoie vrai si l'action est autorisée (et la compte), faux si la limite est atteinte.
create or replace function public.rate_ok(p_key text, p_max int, p_window interval)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  delete from public.rate_events where created_at < now() - interval '2 days';
  select count(*) into n from public.rate_events where key = p_key and created_at > now() - p_window;
  if n >= p_max then
    return false;
  end if;
  insert into public.rate_events (key) values (p_key);
  return true;
end $$;
revoke all on function public.rate_ok(text, int, interval) from public, anon, authenticated;

-- ───────────────────────── Boutiques ─────────────────────────

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  -- null : boutique de démonstration, sans propriétaire.
  owner_id uuid unique references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  shop_name text not null check (char_length(btrim(shop_name)) between 2 and 60),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 40),
  promo text not null default '' check (char_length(promo) <= 60),
  bio text not null default '' check (char_length(bio) <= 200),
  -- Format international E.164 sans « + ».
  whatsapp text not null check (whatsapp ~ '^[1-9][0-9]{7,14}$'),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  logo_path text check (logo_path ~ '^/boutiques/[a-z0-9-]+\.svg$'),
  selling boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended', 'closed')),
  status_reason text check (char_length(status_reason) <= 300),
  is_demo boolean not null default false,
  follower_count int not null default 0 check (follower_count >= 0),
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  check (is_demo or consent_at is not null),
  check (is_demo or owner_id is not null)
);
create index vendors_status_idx on public.vendors (status);
create trigger vendors_touch before update on public.vendors
  for each row execute function public.touch_updated_at();

-- Un vendeur ne choisit ni son statut, ni son propriétaire, ni ses compteurs.
create or replace function public.vendors_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  verified boolean;
  approval boolean;
begin
  if current_setting('app.bypass_guard', true) = 'on' or public.is_trusted() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if not public.is_active() then
      raise exception 'Compte suspendu' using errcode = '42501';
    end if;
    if not public.rate_ok('shop:' || auth.uid(), 3, interval '1 day') then
      raise exception 'Trop de tentatives, réessaie demain' using errcode = 'P0001';
    end if;
    select esp_verified into verified from public.profiles where id = auth.uid();
    select require_shop_approval into approval from public.settings;
    new.owner_id := auth.uid();
    new.is_demo := false;
    new.follower_count := 0;
    new.logo_path := null;
    new.closed_at := null;
    new.status_reason := null;
    new.status := case when verified or not approval then 'approved' else 'pending' end;
    new.consent_at := coalesce(new.consent_at, now());
    return new;
  end if;
  -- UPDATE par le propriétaire
  if not public.is_admin() then
    if new.owner_id is distinct from old.owner_id or new.status is distinct from old.status
       or new.is_demo is distinct from old.is_demo or new.follower_count is distinct from old.follower_count
       or new.logo_path is distinct from old.logo_path or new.status_reason is distinct from old.status_reason
       or new.closed_at is distinct from old.closed_at or new.consent_at is distinct from old.consent_at
       or new.created_at is distinct from old.created_at or new.id is distinct from old.id then
      raise exception 'Modification non autorisée' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger vendors_guard before insert or update on public.vendors
  for each row execute function public.vendors_guard();

alter table public.vendors enable row level security;

create policy vendors_read on public.vendors for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy vendors_insert on public.vendors for insert to authenticated
  with check (owner_id = auth.uid() and public.is_active());
create policy vendors_update on public.vendors for update to authenticated
  using (owner_id = auth.uid() and public.is_active() and status in ('pending', 'approved'))
  with check (owner_id = auth.uid());

-- ───────────────────────── Produits ─────────────────────────

create table public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  price int not null check (price between 5 and 1000000),
  old_price int check (old_price is null or (old_price > price and old_price <= 1000000)),
  unit text not null default '' check (char_length(unit) <= 20),
  category text not null check (category in ('manger', 'boissons', 'impression', 'fournitures', 'mode', 'tech', 'services')),
  -- Chemin dans le stockage « products » (<uid>/<uuid>.webp) ou photo de démo locale.
  image_path text check (image_path ~ '^(/demo/[a-z0-9-]+\.(webp|jpg)|[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png))$'),
  gallery text[] not null default '{}' check (cardinality(gallery) <= 4),
  description text not null default '' check (char_length(description) <= 1000),
  available boolean not null default true,
  -- Fin de disponibilité (heure de Dakar convertie), null = sans limite.
  available_until timestamptz,
  stock int check (stock is null or stock between 0 and 9999),
  stock_updated_at timestamptz,
  hidden boolean not null default false,
  hidden_reason text check (char_length(hidden_reason) <= 300),
  is_demo boolean not null default false,
  view_count int not null default 0,
  contact_count int not null default 0,
  waiting_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_text text generated always as (public.norm(name || ' ' || description || ' ' || category)) stored
);
create index products_vendor_idx on public.products (vendor_id);
create index products_category_idx on public.products (category);
create index products_search_trgm on public.products using gin (search_text extensions.gin_trgm_ops);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

create or replace function public.owns_vendor(p_vendor uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.vendors v
    where v.id = p_vendor and v.owner_id = auth.uid() and v.status in ('pending', 'approved')
  ) and public.is_active()
$$;

create or replace function public.products_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
  img text;
begin
  if tg_op = 'UPDATE' and new.stock is distinct from old.stock or tg_op = 'INSERT' and new.stock is not null then
    new.stock_updated_at := now();
    if new.stock = 0 then
      new.available := false;
    end if;
  end if;
  if current_setting('app.bypass_guard', true) = 'on' or public.is_trusted() then
    return new;
  end if;
  if public.is_admin() and tg_op = 'UPDATE' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if not public.rate_ok('product:' || auth.uid(), 40, interval '1 day') then
      raise exception 'Trop de produits ajoutés aujourd''hui' using errcode = 'P0001';
    end if;
    new.is_demo := false;
    new.hidden := false;
    new.hidden_reason := null;
    new.view_count := 0;
    new.contact_count := 0;
    new.waiting_count := 0;
  else
    if new.vendor_id is distinct from old.vendor_id or new.hidden is distinct from old.hidden
       or new.hidden_reason is distinct from old.hidden_reason or new.is_demo is distinct from old.is_demo
       or new.view_count is distinct from old.view_count or new.contact_count is distinct from old.contact_count
       or new.waiting_count is distinct from old.waiting_count or new.created_at is distinct from old.created_at then
      raise exception 'Modification non autorisée' using errcode = '42501';
    end if;
  end if;
  -- Les photos doivent être dans le dossier du vendeur.
  select owner_id into owner from public.vendors where id = new.vendor_id;
  foreach img in array (array[new.image_path] || new.gallery) loop
    if img is not null and img not like '/demo/%' and split_part(img, '/', 1) <> owner::text then
      raise exception 'Photo non autorisée' using errcode = '42501';
    end if;
  end loop;
  return new;
end $$;
create trigger products_guard before insert or update on public.products
  for each row execute function public.products_guard();

alter table public.products enable row level security;

create policy products_read on public.products for select using (
  (not hidden and exists (select 1 from public.vendors v where v.id = vendor_id and v.status = 'approved'))
  or public.owns_vendor(vendor_id)
  or public.is_admin()
);
create policy products_insert on public.products for insert to authenticated
  with check (public.owns_vendor(vendor_id));
create policy products_update on public.products for update to authenticated
  using (public.owns_vendor(vendor_id)) with check (public.owns_vendor(vendor_id));
create policy products_delete on public.products for delete to authenticated
  using (public.owns_vendor(vendor_id));

-- Un produit est commandable maintenant (même règle que l'interface).
create or replace function public.product_is_live(p public.products) returns boolean
language sql stable set search_path = '' as $$
  select p.available and not p.hidden
     and (p.available_until is null or p.available_until > now())
     and exists (select 1 from public.vendors v where v.id = p.vendor_id and v.selling and v.status = 'approved')
$$;

-- ───────────────────────── Statistiques (dédupliquées) ─────────────────────────

create table public.product_events (
  product_id uuid not null references public.products (id) on delete cascade,
  kind text not null check (kind in ('view', 'contact')),
  -- Empreinte anonyme du visiteur (hachée côté serveur, renouvelée chaque jour).
  viewer text not null check (char_length(viewer) between 16 and 128),
  day date not null default (now() at time zone 'Africa/Dakar')::date,
  created_at timestamptz not null default now(),
  primary key (product_id, kind, viewer, day)
);
alter table public.product_events enable row level security;

-- Appelée uniquement par le serveur (clé secrète). Ignore le propriétaire et les doublons du jour.
create or replace function public.record_event(p_product uuid, p_kind text, p_viewer text, p_user uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
  inserted int;
begin
  select v.owner_id into owner from public.products p join public.vendors v on v.id = p.vendor_id where p.id = p_product;
  if not found or (p_user is not null and owner = p_user) then
    return;
  end if;
  if not public.rate_ok('event:' || p_viewer, 300, interval '1 hour') then
    return;
  end if;
  insert into public.product_events (product_id, kind, viewer) values (p_product, p_kind, p_viewer)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted > 0 then
    perform set_config('app.bypass_guard', 'on', true);
    if p_kind = 'view' then
      update public.products set view_count = view_count + 1 where id = p_product;
    else
      update public.products set contact_count = contact_count + 1 where id = p_product;
    end if;
    perform set_config('app.bypass_guard', 'off', true);
  end if;
end $$;
revoke all on function public.record_event(uuid, text, text, uuid) from public, anon, authenticated;

-- Tendances de la semaine : contacts WhatsApp distincts sur 7 jours.
create or replace function public.trending(p_limit int default 12)
returns table (product_id uuid, contacts bigint)
language sql stable security definer set search_path = '' as $$
  select e.product_id, count(*) as contacts
  from public.product_events e
  join public.products p on p.id = e.product_id and not p.hidden
  join public.vendors v on v.id = p.vendor_id and v.status = 'approved'
  where e.kind = 'contact' and e.day > (now() at time zone 'Africa/Dakar')::date - 7
  group by e.product_id
  order by contacts desc
  limit least(p_limit, 50)
$$;

-- Tableau de bord du vendeur connecté (7 derniers jours).
create or replace function public.my_stats()
returns table (product_id uuid, views_7d bigint, contacts_7d bigint)
language sql stable security definer set search_path = '' as $$
  select p.id,
    count(*) filter (where e.kind = 'view'),
    count(*) filter (where e.kind = 'contact')
  from public.products p
  join public.vendors v on v.id = p.vendor_id and v.owner_id = auth.uid()
  left join public.product_events e on e.product_id = p.id and e.day > (now() at time zone 'Africa/Dakar')::date - 7
  group by p.id
$$;

-- ───────────────────────── Abonnements, alertes, notifications ─────────────────────────

create table public.follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, vendor_id)
);
create index follows_vendor_idx on public.follows (vendor_id);
alter table public.follows enable row level security;
create policy follows_own on public.follows for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_active());

create table public.alerts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index alerts_product_idx on public.alerts (product_id);
alter table public.alerts enable row level security;
create policy alerts_own on public.alerts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_active());

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  kind text not null check (kind in ('back_in_stock', 'shop_approved', 'shop_status', 'report_handled', 'product_hidden', 'account_status')),
  message text not null default '' check (char_length(message) <= 300),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
create policy notifications_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_mark on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

-- Compteurs tenus par la base.
create or replace function public.follows_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('app.bypass_guard', 'on', true);
  if tg_op = 'INSERT' then
    if not public.rate_ok('follow:' || new.user_id, 100, interval '1 day') then
      raise exception 'Trop d''actions aujourd''hui' using errcode = 'P0001';
    end if;
    update public.vendors set follower_count = follower_count + 1 where id = new.vendor_id;
  else
    update public.vendors set follower_count = greatest(0, follower_count - 1) where id = old.vendor_id;
  end if;
  perform set_config('app.bypass_guard', 'off', true);
  return null;
end $$;
create trigger follows_count after insert or delete on public.follows
  for each row execute function public.follows_count();

create or replace function public.alerts_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('app.bypass_guard', 'on', true);
  if tg_op = 'INSERT' then
    if not public.rate_ok('alert:' || new.user_id, 100, interval '1 day') then
      raise exception 'Trop d''actions aujourd''hui' using errcode = 'P0001';
    end if;
    update public.products set waiting_count = waiting_count + 1 where id = new.product_id;
  else
    update public.products set waiting_count = greatest(0, waiting_count - 1) where id = old.product_id;
  end if;
  perform set_config('app.bypass_guard', 'off', true);
  return null;
end $$;
create trigger alerts_count after insert or delete on public.alerts
  for each row execute function public.alerts_count();

-- Retour en vente : les personnes qui attendaient reçoivent une notification (sur tous leurs appareils).
create or replace function public.notify_back(p_product uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  pr public.products;
begin
  select * into pr from public.products where id = p_product;
  if pr.id is null or not public.product_is_live(pr) then
    return;
  end if;
  insert into public.notifications (user_id, product_id, kind, message)
  select a.user_id, a.product_id, 'back_in_stock', pr.name || ' est de nouveau disponible'
  from public.alerts a where a.product_id = p_product;
  delete from public.alerts where product_id = p_product;
end $$;
revoke all on function public.notify_back(uuid) from public, anon, authenticated;

create or replace function public.products_back() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.available and (not old.available or old.hidden and not new.hidden) then
    perform public.notify_back(new.id);
  end if;
  return null;
end $$;
create trigger products_back after update of available, hidden on public.products
  for each row execute function public.products_back();

create or replace function public.vendors_back() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid;
begin
  if (new.selling and not old.selling) or (new.status = 'approved' and old.status <> 'approved') then
    for pid in select id from public.products where vendor_id = new.id and available loop
      perform public.notify_back(pid);
    end loop;
  end if;
  return null;
end $$;
create trigger vendors_back after update of selling, status on public.vendors
  for each row execute function public.vendors_back();

-- ───────────────────────── « Je cherche » ─────────────────────────

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(btrim(text)) between 2 and 80),
  norm_text text not null unique,
  count int not null default 1,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
alter table public.wishes enable row level security;
create policy wishes_read on public.wishes for select using (not hidden or public.is_admin());

create table public.wish_votes (
  wish_id uuid not null references public.wishes (id) on delete cascade,
  voter text not null,
  day date not null default (now() at time zone 'Africa/Dakar')::date,
  primary key (wish_id, voter, day)
);
alter table public.wish_votes enable row level security;

-- Appelée par le serveur avec une empreinte anonyme : 5 demandes par jour et par personne.
create or replace function public.add_wish(p_text text, p_voter text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
  n text;
  w uuid;
begin
  if char_length(t) < 2 or char_length(t) > 80 then
    return 'invalid';
  end if;
  if not public.rate_ok('wish:' || p_voter, 5, interval '1 day') then
    return 'limited';
  end if;
  n := public.norm(t);
  insert into public.wishes (text, norm_text) values (t, n)
  on conflict (norm_text) do nothing
  returning id into w;
  if w is null then
    select id into w from public.wishes where norm_text = n;
    insert into public.wish_votes (wish_id, voter) values (w, p_voter) on conflict do nothing;
    if found then
      update public.wishes set count = count + 1, last_at = now() where id = w;
    end if;
  else
    insert into public.wish_votes (wish_id, voter) values (w, p_voter);
  end if;
  return 'ok';
end $$;
revoke all on function public.add_wish(text, text) from public, anon, authenticated;

-- ───────────────────────── Signalements ─────────────────────────

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  product_id uuid references public.products (id) on delete cascade,
  vendor_id uuid references public.vendors (id) on delete cascade,
  reason text not null check (reason in ('arnaque', 'interdit', 'faux_profil', 'harcelement', 'prix_trompeur', 'autre')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolution text check (char_length(resolution) <= 500),
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  check (product_id is not null or vendor_id is not null)
);
create index reports_status_idx on public.reports (status, created_at desc);
create unique index reports_once on public.reports (reporter_id, coalesce(product_id, vendor_id)) where status = 'open';
alter table public.reports enable row level security;

create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open' and handled_by is null and public.is_active());
create policy reports_read on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

create or replace function public.reports_rate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.rate_ok('report:' || auth.uid(), 10, interval '1 day') then
    raise exception 'Trop de signalements aujourd''hui' using errcode = 'P0001';
  end if;
  if new.product_id is not null then
    select vendor_id into new.vendor_id from public.products where id = new.product_id;
  end if;
  return new;
end $$;
create trigger reports_rate before insert on public.reports
  for each row execute function public.reports_rate();

-- ───────────────────────── Fonctions du vendeur ─────────────────────────

-- « 1 vendu » : décrémente le stock (et coupe le produit à zéro).
create or replace function public.sold_one(p_product uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  s int;
begin
  if not exists (select 1 from public.products p where p.id = p_product and public.owns_vendor(p.vendor_id)) then
    raise exception 'Non autorisé' using errcode = '42501';
  end if;
  update public.products set stock = greatest(0, coalesce(stock, 1) - 1)
  where id = p_product returning stock into s;
  return s;
end $$;

-- Fermer sa boutique : masquée tout de suite, données purgées après 30 jours.
create or replace function public.close_my_shop() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('app.bypass_guard', 'on', true);
  update public.vendors set status = 'closed', selling = false, closed_at = now()
  where owner_id = auth.uid() and status <> 'closed';
  perform set_config('app.bypass_guard', 'off', true);
end $$;

create or replace function public.purge_closed_shops() returns int
language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  delete from public.vendors where status = 'closed' and closed_at < now() - interval '30 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.purge_closed_shops() from public, anon, authenticated;

-- Demande de vérification manuelle (étudiant sans e-mail institutionnel).
create or replace function public.request_verification(p_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(btrim(coalesce(p_note, ''))) < 3 or char_length(p_note) > 300 then
    raise exception 'Précise ta promo et ta filière' using errcode = '22023';
  end if;
  update public.profiles set verification_note = btrim(p_note), verification_requested_at = now()
  where id = auth.uid() and status = 'active';
end $$;

-- ───────────────────────── Fonctions d'administration (journalisées) ─────────────────────────

create or replace function public.admin_guard() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Réservé à l''administration' using errcode = '42501';
  end if;
end $$;

create or replace function public.admin_set_vendor_status(p_vendor uuid, p_status text, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  perform public.admin_guard();
  if p_status not in ('pending', 'approved', 'suspended') then
    raise exception 'Statut inconnu' using errcode = '22023';
  end if;
  update public.vendors set status = p_status, status_reason = nullif(btrim(coalesce(p_reason, '')), '')
  where id = p_vendor returning owner_id into owner;
  if owner is not null then
    insert into public.notifications (user_id, kind, message) values (
      owner,
      case when p_status = 'approved' then 'shop_approved' else 'shop_status' end,
      case p_status
        when 'approved' then 'Ta boutique est validée : tout le campus peut la voir.'
        when 'suspended' then 'Ta boutique est suspendue' || coalesce(' : ' || p_reason, '.') || ' Tu peux contester en répondant à l''équipe.'
        else 'Ta boutique est en attente de validation.'
      end
    );
  end if;
  perform public.log_admin('vendor_status', 'vendor', p_vendor::text, jsonb_build_object('status', p_status, 'reason', p_reason));
end $$;

create or replace function public.admin_set_product_hidden(p_product uuid, p_hidden boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.products set hidden = p_hidden, hidden_reason = case when p_hidden then p_reason end where id = p_product;
  -- Le vendeur est prévenu, avec le motif, et peut contester.
  insert into public.notifications (user_id, product_id, kind, message)
  select v.owner_id, p.id, 'product_hidden',
    left(case when p_hidden
      then 'Ton annonce « ' || p.name || ' » a été masquée' || coalesce(' : ' || p_reason, '.') || ' Tu peux contester en répondant à l''équipe.'
      else 'Ton annonce « ' || p.name || ' » est de nouveau visible.' end, 300)
  from public.products p join public.vendors v on v.id = p.vendor_id
  where p.id = p_product and v.owner_id is not null;
  perform public.log_admin(case when p_hidden then 'product_hide' else 'product_show' end, 'product', p_product::text,
    jsonb_build_object('reason', p_reason));
end $$;

create or replace function public.admin_set_user(p_user uuid, p_status text default null, p_verified boolean default null,
  p_role text default null, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  if p_user = auth.uid() and (p_status = 'suspended' or p_role = 'user') then
    raise exception 'Tu ne peux pas te retirer tes propres droits' using errcode = '22023';
  end if;
  update public.profiles set
    status = coalesce(p_status, status),
    esp_verified = coalesce(p_verified, esp_verified),
    role = coalesce(p_role, role),
    suspended_reason = case when p_status = 'suspended' then p_reason when p_status = 'active' then null else suspended_reason end
  where id = p_user;
  if p_status = 'suspended' then
    perform set_config('app.bypass_guard', 'on', true);
    update public.vendors set status = 'suspended', status_reason = p_reason where owner_id = p_user and status <> 'closed';
    perform set_config('app.bypass_guard', 'off', true);
  end if;
  -- Vérifié : sa boutique en attente est validée.
  if p_verified then
    perform set_config('app.bypass_guard', 'on', true);
    update public.vendors set status = 'approved' where owner_id = p_user and status = 'pending';
    perform set_config('app.bypass_guard', 'off', true);
  end if;
  if p_status is not null or p_verified is not null then
    insert into public.notifications (user_id, kind, message) values (p_user, 'account_status', left(
      case
        when p_status = 'suspended' then 'Ton compte est suspendu' || coalesce(' : ' || p_reason, '.') || ' Tu peux contester en répondant à l''équipe.'
        when p_status = 'active' then 'Ton compte est de nouveau actif.'
        when p_verified then 'Ton appartenance à l''ESP est vérifiée.'
        else 'Ton statut « vérifié ESP » a été retiré.'
      end, 300));
  end if;
  perform public.log_admin('user_update', 'user', p_user::text,
    jsonb_strip_nulls(jsonb_build_object('status', p_status, 'verified', p_verified, 'role', p_role, 'reason', p_reason)));
end $$;

create or replace function public.admin_resolve_report(p_report uuid, p_status text, p_resolution text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.reports;
begin
  perform public.admin_guard();
  if p_status not in ('resolved', 'dismissed') then
    raise exception 'Statut inconnu' using errcode = '22023';
  end if;
  update public.reports set status = p_status, resolution = p_resolution, handled_by = auth.uid(), handled_at = now()
  where id = p_report returning * into r;
  if r.reporter_id is not null then
    insert into public.notifications (user_id, kind, message) values (r.reporter_id, 'report_handled',
      'Ton signalement a été traité. Merci de garder le campus sûr.');
  end if;
  perform public.log_admin('report_' || p_status, 'report', p_report::text, jsonb_build_object('resolution', p_resolution));
end $$;

create or replace function public.admin_set_wish_hidden(p_wish uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.wishes set hidden = p_hidden where id = p_wish;
  perform public.log_admin(case when p_hidden then 'wish_hide' else 'wish_show' end, 'wish', p_wish::text);
end $$;

create or replace function public.admin_update_settings(p_domains text[], p_require_approval boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  update public.settings set
    allowed_email_domains = (select coalesce(array_agg(distinct lower(btrim(d))), '{}') from unnest(p_domains) d where btrim(d) ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
    require_shop_approval = p_require_approval,
    updated_at = now();
  perform public.log_admin('settings', 'settings', 'platform', jsonb_build_object('domains', p_domains, 'require_approval', p_require_approval));
end $$;

-- Vue d'ensemble pour l'administration.
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.admin_guard();
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'suspended_users', (select count(*) from public.profiles where status = 'suspended'),
    'pending_verifications', (select count(*) from public.profiles where verification_requested_at is not null and not esp_verified and status = 'active'),
    'shops_approved', (select count(*) from public.vendors where status = 'approved' and not is_demo),
    'shops_pending', (select count(*) from public.vendors where status = 'pending'),
    'shops_suspended', (select count(*) from public.vendors where status = 'suspended'),
    'products', (select count(*) from public.products where not is_demo),
    'products_hidden', (select count(*) from public.products where hidden),
    'reports_open', (select count(*) from public.reports where status = 'open'),
    'contacts_7d', (select count(*) from public.product_events where kind = 'contact' and day > (now() at time zone 'Africa/Dakar')::date - 7),
    'wishes', (select count(*) from public.wishes where not hidden)
  );
end $$;

-- Lecture des profils : soi-même ou administration. Aucune écriture directe.
alter table public.profiles enable row level security;
create policy profiles_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());

alter table public.settings enable row level security;
create policy settings_read on public.settings for select using (true);

alter table public.admin_actions enable row level security;
create policy admin_actions_read on public.admin_actions for select to authenticated using (public.is_admin());

alter table public.rate_events enable row level security;

-- ───────────────────────── Recherche ─────────────────────────

create table public.synonyms (
  word text primary key,
  expands_to text[] not null
);
alter table public.synonyms enable row level security;
create policy synonyms_read on public.synonyms for select using (true);

insert into public.synonyms (word, expands_to) values
  ('madd', array['saba', 'madd']),
  ('saba', array['madd']),
  ('bouye', array['pain de singe', 'baobab']),
  ('baobab', array['bouye']),
  ('thiakry', array['degue', 'thiakry', 'chakry']),
  ('degue', array['thiakry']),
  ('photocopie', array['impression', 'scan']),
  ('imprimer', array['impression']),
  ('chargeur', array['chargeur', 'cable', 'usb']),
  ('calculette', array['calculatrice', 'casio']),
  ('cafe', array['cafe touba', 'touba']),
  ('sac', array['tote', 'sac']),
  ('cours', array['cours', 'soutien', 'td']),
  ('jus', array['jus', 'bissap', 'bouye', 'madd']);

-- Recherche tolérante : accents, pluriels simples, fautes légères, synonymes. Respecte la RLS.
create or replace function public.search_products(
  q text default '',
  cat text default null,
  only_live boolean default false,
  max_price int default null,
  sort text default 'pertinence',
  lim int default 24,
  off int default 0
) returns setof public.products
language sql stable security invoker set search_path = '' as $$
  with words as (
    select distinct case when char_length(w) > 3 then regexp_replace(w, '(s|x)$', '') else w end as w, w as orig
    from regexp_split_to_table(public.norm(q), '[^a-z0-9]+') w
    where char_length(w) >= 2
  ),
  expanded as (
    select w.w as base, unnest(array[w.w] || coalesce(s.expands_to, '{}')) as term
    from words w left join public.synonyms s on s.word in (w.w, w.orig)
  ),
  nw as (select count(*) as n from words)
  select p.*
  from public.products p
  cross join nw
  cross join lateral (
    select coalesce(sum(best), 0) as score from (
      select max(case when p.search_text like '%' || e.term || '%' then 1.0
                      else (case when extensions.word_similarity(e.term, p.search_text) >= 0.6
                                 then extensions.word_similarity(e.term, p.search_text) else 0 end) end) as best
      from expanded e group by e.base
    ) b
  ) sc
  where (cat is null or p.category = cat)
    and (max_price is null or p.price <= max_price)
    and (not only_live or public.product_is_live(p))
    and (nw.n = 0 or sc.score >= nw.n * 0.6)
  order by
    public.product_is_live(p) desc,
    case when sort = 'prix_asc' then p.price end asc,
    case when sort = 'prix_desc' then p.price end desc,
    case when sort = 'recent' then p.created_at end desc,
    case when sort = 'pertinence' then sc.score end desc,
    p.contact_count desc,
    p.created_at desc
  limit least(greatest(lim, 1), 60) offset greatest(off, 0)
$$;

-- ───────────────────────── Stockage des photos ─────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Limite de dépôts par jour, appelée par la règle de stockage avec les droits du propriétaire.
create or replace function public.upload_ok() returns boolean
language sql volatile security definer set search_path = '' as $$
  select public.is_active() and public.rate_ok('upload:' || auth.uid(), 60, interval '1 day')
$$;

create policy products_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text and public.upload_ok());
create policy products_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text);
create policy products_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────────────────────── Droits des rôles API ─────────────────────────

revoke all on all tables in schema public from anon, authenticated;
grant select on public.vendors, public.products, public.wishes, public.settings, public.synonyms to anon, authenticated;
grant insert, update on public.vendors to authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, insert, delete on public.follows, public.alerts to authenticated;
grant select, update, delete on public.notifications to authenticated;
grant select, insert on public.reports to authenticated;
grant select on public.profiles, public.admin_actions to authenticated;
-- Colonnes privées : l'e-mail d'un vendeur n'est jamais exposé (les profils ne sont lisibles que par soi-même et l'admin).

revoke execute on all functions in schema public from anon, public;
grant execute on function public.search_products(text, text, boolean, int, text, int, int) to anon, authenticated;
grant execute on function public.product_is_live(public.products) to anon, authenticated;
grant execute on function public.trending(int) to anon, authenticated;
grant execute on function public.norm(text), public.is_trusted() to anon, authenticated;
grant execute on function public.is_admin(), public.is_active(), public.owns_vendor(uuid) to anon, authenticated;
grant execute on function public.my_stats(), public.sold_one(uuid), public.close_my_shop(), public.upload_ok(),
  public.request_verification(text), public.admin_set_vendor_status(uuid, text, text),
  public.admin_set_product_hidden(uuid, boolean, text), public.admin_set_user(uuid, text, boolean, text, text),
  public.admin_resolve_report(uuid, text, text), public.admin_set_wish_hidden(uuid, boolean),
  public.admin_update_settings(text[], boolean), public.admin_overview() to authenticated;
revoke execute on function public.record_event(uuid, text, text, uuid), public.add_wish(text, text),
  public.purge_closed_shops(), public.rate_ok(text, int, interval), public.log_admin(text, text, text, jsonb),
  public.notify_back(uuid) from authenticated;
grant execute on function public.record_event(uuid, text, text, uuid), public.add_wish(text, text),
  public.purge_closed_shops(), public.rate_ok(text, int, interval) to service_role;

-- Purge quotidienne des boutiques fermées depuis 30 jours (si pg_cron est disponible).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('purge-closed-shops', '17 3 * * *', 'select public.purge_closed_shops()');
exception when others then
  raise notice 'pg_cron indisponible : purge à lancer manuellement';
end $$;
