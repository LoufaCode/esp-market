-- Sécurité (le site attaqué comme le ferait un pirate) et tableau de bord de l'admin. À lancer après 0008. N'efface aucune donnée.

-- ───────── 1. Seulement des comptes Google ─────────
-- L'adresse d'inscription par e-mail de Supabase reste joignable par un robot : ces comptes n'ont pas de profil, donc aucun droit.
-- Si la vraie personne se connecte ensuite avec Google, son profil est créé à ce moment-là.
create function private.reserved(t text) returns boolean language sql immutable set search_path = '' as $$
  select replace(private.norm(coalesce(t, '')), ' ', '') ~ '(espmarket|administrat|^admin$|^support$)'
$$;

create or replace function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  nm text := left(coalesce(new.raw_user_meta_data ->> 'given_name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60);
begin
  if coalesce(to_jsonb(new) ->> 'is_anonymous', 'false') = 'true'
     or (coalesce(new.raw_app_meta_data ->> 'provider', 'google') <> 'google' and not coalesce(new.raw_app_meta_data -> 'providers', '[]') ? 'google') then
    return new;
  end if;
  insert into public.profiles (id, name) values (new.id, case when private.reserved(nm) then '' else nm end) on conflict do nothing;
  return new;
end $$;
create trigger on_user_linked after update of raw_app_meta_data on auth.users for each row execute function private.new_user();

-- ───────── 2. Personne ne se fait passer pour l'équipe ─────────
create function private.check_profile_name() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role <> 'admin' and new.name is distinct from old.name and private.reserved(new.name) then raise exception 'Ce nom est réservé à l''équipe'; end if;
  return new;
end $$;
create trigger profiles_name before update of name on public.profiles for each row execute function private.check_profile_name();

create function private.check_shop_name() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (private.reserved(new.shop_name) or private.reserved(new.first_name)) and not exists (select 1 from public.profiles where id = new.owner_id and role = 'admin') then
    raise exception 'Ce nom est réservé à l''équipe';
  end if;
  return new;
end $$;
create trigger shops_name before insert or update of shop_name, first_name on public.shops for each row execute function private.check_shop_name();

-- ───────── 3. Pas de lien ni de numéro là où tout le monde lit ─────────
create function private.no_ad(t text) returns void language plpgsql immutable set search_path = '' as $$
begin
  if t ~* '(https?:|www\.|wa\.me|t\.me|[a-z0-9]\.(com|sn|net|org|app|me|link|ly|shop|xyz)([^a-z]|$))' or t ~ '7[05678]([ ./-]?[0-9]){7}' then
    raise exception 'Pas de lien ni de numéro ici';
  end if;
end $$;
create function private.check_public_text() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.no_ad(case tg_table_name when 'wishes' then to_jsonb(new) ->> 'text' else to_jsonb(new) ->> 'comment' end);
  return new;
end $$;
create trigger wishes_text before insert on public.wishes for each row execute function private.check_public_text();
create trigger reviews_text before insert or update of comment on public.reviews for each row execute function private.check_public_text();

-- ───────── 4. Le numéro d'un vendeur ne se demande plus : il vient avec une commande ─────────
drop function public.shop_contact(uuid);

-- ───────── 5. Alertes en boucle ─────────
create or replace function public.add_review(p_order uuid, p_rating int, p_comment text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  o public.orders;
  fresh boolean;
begin
  select * into o from public.orders where id = p_order and buyer_id = u and status = 'done';
  if o.id is null then raise exception 'Tu pourras donner ton avis une fois la commande récupérée'; end if;
  if o.updated_at < now() - interval '30 days' then raise exception 'C''est trop tard : un avis se donne dans les 30 jours'; end if;
  insert into public.reviews (order_id, shop_id, buyer_id, author, rating, comment)
  values (o.id, o.shop_id, u, split_part(o.buyer_name, ' ', 1), p_rating, btrim(coalesce(p_comment, '')))
  on conflict (order_id) do update set rating = excluded.rating, comment = excluded.comment
  returning xmax = 0 into fresh;
  -- Modifier son avis en boucle ne fait pas sonner le téléphone du vendeur.
  if fresh then perform private.notify((select owner_id from public.shops where id = o.shop_id), 'review', 'Nouvel avis : ' || p_rating || ' sur 5', '/vendeur/avis'); end if;
end $$;

create or replace function public.answer_review(p_order uuid, p_reply text default null, p_report boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
  r public.reviews;
begin
  select * into r from public.reviews where order_id = p_order and shop_id = s.id for update;
  if r.order_id is null then raise exception 'Avis introuvable'; end if;
  if p_report then
    update public.reviews set reported = true where order_id = p_order;
    perform private.notify_admins(s.shop_name || ' conteste un avis');
    return;
  end if;
  update public.reviews set reply = nullif(btrim(coalesce(p_reply, '')), '') where order_id = p_order;
  if r.reply is null and not exists (select 1 from public.notifications n where n.user_id = r.buyer_id and n.kind = 'review' and n.href = '/v/' || s.slug and n.created_at > now() - interval '1 day') then
    perform private.notify(r.buyer_id, 'review', s.shop_name || ' a répondu à ton avis', '/v/' || s.slug);
  end if;
end $$;

-- ───────── 6. Un vendeur signalé n'efface pas les preuves en supprimant son compte ─────────
create or replace function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  if exists (select 1 from public.orders where status in ('sent', 'accepted', 'ready')
             and (buyer_id = u or shop_id in (select id from public.shops where owner_id = u))) then
    raise exception 'Termine ou annule d''abord tes commandes en cours';
  end if;
  -- Sinon il suffirait de supprimer son compte et de revenir comme si de rien n'était.
  if exists (select 1 from public.shops where owner_id = u and status = 'suspended')
     or exists (select 1 from public.buyer_reports b join public.orders o on o.id = b.order_id where o.buyer_id = u and b.open)
     or exists (select 1 from public.reports r join public.shops x on x.id = r.shop_id where x.owner_id = u and r.open)
     or exists (select 1 from public.threads t join public.shops x on x.id = t.shop_id where t.report_open and (t.buyer_id = u or x.owner_id = u)) then
    raise exception 'Un signalement est en cours. Écris-nous pour supprimer ton compte';
  end if;
  update public.orders set buyer_name = 'Compte supprimé', buyer_phone = '', note = '', pickup = '' where buyer_id = u;
  update public.reviews set author = 'Étudiant' where buyer_id = u;
  delete from auth.users where id = u;
end $$;

-- ───────── 7. Remplir le stockage demande plus que des comptes vides ─────────
create or replace function private.photo_quota_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not blocked)
    and (select count(*) from storage.objects where bucket_id = 'photos' and split_part(name, '/', 1) = auth.uid()::text)
      < coalesce((select case s.status when 'active' then 100 when 'pending' then 40 else 0 end from public.shops s where s.owner_id = auth.uid()), 10)
$$;

-- ───────── 8. Qui est derrière chaque boutique ─────────
alter table public.shops add column full_name text check (char_length(full_name) <= 80);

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
    perform private.notify_admins('Boutique à valider : ' || nm);
    return;
  end if;
  update public.shops set first_name = btrim(p ->> 'firstName'), promo = btrim(coalesce(p ->> 'promo', '')),
    bio = btrim(coalesce(p ->> 'bio', '')), color = p ->> 'color',
    logo = lg, cover = cv, full_name = fn where id = s.id;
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

create or replace function public.my_state() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  s public.shops;
  pr public.profiles;
begin
  select * into pr from public.profiles where id = u;
  if pr.id is null then return null; end if;
  select * into s from public.shops where owner_id = u;
  return jsonb_build_object(
    'user', jsonb_build_object('id', pr.id, 'name', pr.name, 'phone', pr.phone, 'admin', pr.role = 'admin', 'blocked', pr.blocked),
    'follows', coalesce((select jsonb_agg(shop_id) from public.follows where user_id = u), '[]'),
    'alerts', coalesce((select jsonb_agg(product_id) from public.alerts where user_id = u), '[]'),
    'notices', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'href', n.href, 'productId', n.product_id,
                 'read', n.read_at is not null, 'createdAt', private.ms(n.created_at)) order by n.id desc)
                 from (select * from public.notifications where user_id = u order by id desc limit 30) n), '[]'),
    'orders', coalesce((select jsonb_agg(private.order_json(x.o, false) order by x.created_at desc)
                 from (select o, o.created_at from public.orders o where o.buyer_id = u order by o.created_at desc limit 50) x), '[]'),
    'shop', case when s.id is null then null else private.shop_json(s) || jsonb_build_object(
        'whatsapp', s.whatsapp, 'fullName', s.full_name, 'reason', s.status_reason,
        'change', (select jsonb_build_object('shopName', c.shop_name, 'whatsapp', c.whatsapp) from public.shop_changes c where c.shop_id = s.id),
        'views', (select count(*) from public.product_views v join public.products p on p.id = v.product_id
                  where p.shop_id = s.id and v.day > private.today() - 7),
        'revenue', (select coalesce(sum(total), 0) from public.orders where shop_id = s.id and status = 'done' and created_at > now() - interval '7 days')) end,
    'shopProducts', coalesce((select jsonb_agg(private.product_json(p) order by p.created_at desc) from public.products p where p.shop_id = s.id), '[]'),
    'shopOrders', coalesce((select jsonb_agg(private.order_json(x.o, true) order by x.created_at desc)
                 from (select o, o.created_at from public.orders o where o.shop_id = s.id order by o.created_at desc limit 100) x), '[]'));
end $$;

-- ───────── 9. Tableau de bord ─────────
create function public.admin_pulse() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  mo timestamptz := now() - interval '30 days';
  d date := private.today();
begin
  perform private.admin();
  return jsonb_build_object(
    -- L'identité de chaque vendeur : visible ici et nulle part ailleurs.
    'owners', coalesce((select jsonb_object_agg(s.id, jsonb_build_object('userId', s.owner_id, 'name', coalesce(s.full_name, au.raw_user_meta_data ->> 'full_name', au.raw_user_meta_data ->> 'name', p.name),
        'declared', s.full_name is not null, 'email', to_jsonb(au) ->> 'email', 'since', private.ms(p.created_at)))
      from public.shops s join public.profiles p on p.id = s.owner_id join auth.users au on au.id = s.owner_id), '{}'),
    'waiting', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'code', x.code, 'shopId', x.shop_id, 'total', x.total, 'createdAt', private.ms(x.created_at)) order by x.created_at)
      from (select * from public.orders where status = 'sent' and created_at < now() - interval '1 hour' order by created_at limit 20) x), '[]'),
    'funnel', jsonb_build_object(
      'visits', (select count(*) from public.visits where day > d - 30),
      'looked', (select count(distinct (v.visitor, v.day)) from public.product_views v where v.day > d - 30),
      'ordered', (select count(*) from public.orders where created_at > mo),
      'done', (select count(*) from public.orders where created_at > mo and status = 'done')),
    'hours', (select jsonb_agg(coalesce(x.n, 0) order by h.h) from generate_series(0, 23) h(h)
      left join (select extract(hour from created_at at time zone 'Africa/Dakar')::int as h, count(*) as n from public.orders where created_at > mo group by 1) x on x.h = h.h),
    'looks', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'shop', x.shop_name, 'views', x.views, 'orders', x.orders) order by x.views desc, x.name) from (
      select p.id, p.name, s.shop_name, v.views, (select count(distinct i.order_id) from public.order_items i join public.orders o on o.id = i.order_id where i.product_id = p.id and o.created_at > mo) as orders
      from (select product_id, count(*) as views from public.product_views where day > d - 30 group by 1) v
      join public.products p on p.id = v.product_id join public.shops s on s.id = p.shop_id order by v.views desc, p.name limit 10) x), '[]'),
    -- Un même numéro dans plusieurs comptes : un indice, pas une preuve.
    'twins', coalesce((select jsonb_agg(jsonb_build_object('phone', x.phone, 'names', x.names)) from (
      select buyer_phone as phone, jsonb_agg(distinct buyer_name) as names from public.orders where buyer_phone <> '' and buyer_id is not null
      group by 1 having count(distinct buyer_id) > 1 order by count(distinct buyer_id) desc limit 20) x), '[]'),
    'photos', (select jsonb_build_object('n', count(*), 'bytes', coalesce(sum((to_jsonb(o) -> 'metadata' ->> 'size')::bigint), 0)) from storage.objects o),
    'database', pg_database_size(current_database()));
end $$;

-- ───────── Droits ─────────
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.photo_quota_ok(), private.chat_photo_ok(), private.sees_photo(text) to authenticated;
revoke all on function public.admin_pulse() from public, anon, authenticated;
grant execute on function public.admin_pulse() to authenticated;
