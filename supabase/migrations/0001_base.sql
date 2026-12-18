-- ESP Market : base de la vraie version.
-- Principe : AUCUNE table n'est accessible directement depuis le navigateur.
-- Tout passe par les fonctions de 0002_fonctions.sql, qui vérifient qui parle et ce qu'il a le droit de faire.

create schema if not exists private;

-- ───────── Campus (ESP aujourd'hui, UCAD demain : une ligne à ajouter) ─────────
create table public.campuses (
  id text primary key check (id ~ '^[a-z0-9-]{2,20}$'),
  name text not null,
  active boolean not null default true
);
insert into public.campuses (id, name) values ('esp', 'ESP Dakar');

-- ───────── Comptes ─────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  phone text check (phone ~ '^[1-9][0-9]{7,14}$'),
  role text not null default 'user' check (role in ('user', 'admin')),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- ───────── Boutiques ─────────
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  campus_id text not null default 'esp' references public.campuses (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  shop_name text not null check (char_length(btrim(shop_name)) between 2 and 40),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 40),
  promo text not null default '' check (char_length(promo) <= 60),
  bio text not null default '' check (char_length(bio) <= 160),
  color text not null default '#ff6b1a' check (color ~ '^#[0-9a-f]{6}$'),
  -- Jamais renvoyé dans le catalogue public : seulement après une commande ou un contact.
  whatsapp text not null check (whatsapp ~ '^[1-9][0-9]{7,14}$'),
  selling boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  status_reason text check (char_length(status_reason) <= 200),
  last_open_notice date,
  created_at timestamptz not null default now()
);
create index shops_campus on public.shops (campus_id, status);

-- Une boutique validée ne change pas de nom ou de numéro sans l'accord de l'admin.
create table public.shop_changes (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  shop_name text not null,
  whatsapp text not null,
  requested_at timestamptz not null default now()
);

-- ───────── Produits ─────────
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  price int not null check (price between 5 and 1000000),
  old_price int check (old_price > price and old_price <= 2000000),
  unit text not null default '' check (char_length(unit) <= 20),
  category text not null check (category in ('manger', 'boissons', 'impression', 'fournitures', 'mode', 'tech', 'services')),
  images text[] not null default '{}' check (cardinality(images) <= 4),
  description text not null default '' check (char_length(description) <= 600),
  available boolean not null default true,
  until time,
  stock int check (stock between 0 and 9999),
  hidden boolean not null default false,
  hidden_reason text check (char_length(hidden_reason) <= 200),
  -- Emplacement prévu pour les produits sponsorisés (pas encore utilisé par le site).
  sponsored_until timestamptz,
  created_at timestamptz not null default now()
);
create index products_shop on public.products (shop_id);

-- ───────── Commandes ─────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  -- Si l'acheteur supprime son compte, la commande reste pour le vendeur, sans ses coordonnées.
  buyer_id uuid references public.profiles (id) on delete set null,
  shop_id uuid not null references public.shops (id) on delete cascade,
  buyer_name text not null,
  buyer_phone text not null,
  pickup text not null default '' check (char_length(pickup) <= 60),
  note text not null default '' check (char_length(note) <= 200),
  total int not null check (total > 0),
  status text not null default 'sent' check (status in ('sent', 'accepted', 'ready', 'done', 'declined', 'cancelled')),
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_buyer on public.orders (buyer_id, created_at desc);
create index orders_shop on public.orders (shop_id, created_at desc);

create table public.order_items (
  order_id uuid not null references public.orders (id) on delete cascade,
  position int not null,
  product_id uuid references public.products (id) on delete set null,
  -- Nom et prix figés au moment de la commande.
  name text not null,
  price int not null,
  qty int not null check (qty between 1 and 100),
  primary key (order_id, position)
);
create index order_items_product on public.order_items (product_id);

-- Un avis = une commande récupérée.
create table public.reviews (
  order_id uuid primary key references public.orders (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  buyer_id uuid references public.profiles (id) on delete set null,
  author text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 300),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index reviews_shop on public.reviews (shop_id, created_at desc);

-- ───────── Suivis, alertes, notifications ─────────
create table public.follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  primary key (user_id, shop_id)
);
create index follows_shop on public.follows (shop_id);

create table public.alerts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (user_id, product_id)
);
create index alerts_product on public.alerts (product_id);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  href text not null default '/',
  product_id uuid references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user on public.notifications (user_id, created_at desc);

-- ───────── « Je cherche » et signalements ─────────
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  campus_id text not null default 'esp' references public.campuses (id),
  text text not null check (char_length(btrim(text)) between 2 and 60),
  norm text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (campus_id, norm)
);
create table public.wish_votes (
  wish_id uuid not null references public.wishes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (wish_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  reason text not null check (reason in ('arnaque', 'interdit', 'faux', 'prix', 'autre')),
  details text not null default '' check (char_length(details) <= 300),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create index reports_open on public.reports (open, created_at desc);

-- ───────── Mesures : une personne compte une fois par jour ─────────
create table public.visits (
  day date not null default (now() at time zone 'Africa/Dakar')::date,
  campus_id text not null default 'esp' references public.campuses (id),
  visitor uuid not null,
  primary key (day, campus_id, visitor)
);
create table public.product_views (
  day date not null default (now() at time zone 'Africa/Dakar')::date,
  product_id uuid not null references public.products (id) on delete cascade,
  visitor uuid not null,
  primary key (product_id, day, visitor)
);

-- Numéros de vendeurs demandés, pour limiter la récupération en masse.
create table public.contact_reads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  day date not null,
  primary key (user_id, day, shop_id)
);

-- Tout ce que fait un admin laisse une trace.
create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

-- ───────── Fermeture à double tour ─────────
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ───────── Photos : chacun écrit dans son dossier ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Au plus 100 photos par compte (l'offre gratuite de Supabase s'arrête à 1 Go).
create function private.photo_quota_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 100 from storage.objects
  where bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text
$$;
grant usage on schema private to authenticated;

create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text and private.photo_quota_ok());
create policy photos_select on storage.objects for select to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text);
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text);
