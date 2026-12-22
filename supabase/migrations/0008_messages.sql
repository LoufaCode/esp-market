-- Messagerie entre un acheteur et une boutique, délai de réponse, notifications gratuites. À lancer après 0007.

-- ───────── Discussions : une seule par acheteur et par boutique ─────────
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_at timestamptz,
  buyer_seen bigint not null default 0,
  seller_seen bigint not null default 0,
  -- Signalée : la discussion s'arrête, et l'admin peut la lire. Il ne lit aucune autre discussion.
  reported_by uuid references public.profiles (id) on delete set null,
  reported_at timestamptz,
  report text check (char_length(report) <= 300),
  report_open boolean not null default false,
  unique (buyer_id, shop_id)
);
create index threads_shop on public.threads (shop_id, last_at desc);

create table public.messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.threads (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  from_seller boolean not null,
  body text not null default '' check (char_length(body) <= 1000),
  image text,
  product_id uuid references public.products (id) on delete set null,
  -- Temps mis par le vendeur à répondre, noté sur sa réponse.
  waited int,
  created_at timestamptz not null default now(),
  check (body <> '' or image is not null or product_id is not null)
);
create index messages_thread on public.messages (thread_id, id desc);
create index messages_sender on public.messages (sender_id, created_at desc);
create index messages_image on public.messages (image) where image is not null;

alter table public.orders add column answered_at timestamptz;
create function private.mark_answer() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'sent' and new.status in ('accepted', 'declined') then new.answered_at := now(); end if;
  return new;
end $$;
create trigger orders_answer before update of status on public.orders for each row execute function private.mark_answer();

-- ───────── Notifications sur le téléphone ─────────
create table public.push_subs (
  endpoint text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 600),
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 40 and 200),
  auth text not null check (char_length(auth) between 10 and 60),
  created_at timestamptz not null default now()
);
create index push_subs_user on public.push_subs (user_id);
-- Un envoi = un ticket à usage unique. Le site l'échange contre le texte et les appareils : aucun mot de passe à partager.
create table public.push_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  href text not null,
  created_at timestamptz not null default now()
);
create table private.config (key text primary key, value text not null);
insert into private.config values ('push_url', 'https://esp-market.vercel.app/api/push');

do $$
declare t text;
begin
  foreach t in array array['threads', 'messages', 'push_subs', 'push_tickets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Une notification qui échoue ne doit jamais bloquer une commande ou un message.
create function private.push(p_user uuid, p_title text, p_href text) returns void language plpgsql security definer set search_path = '' as $$
declare
  t uuid;
begin
  if not exists (select 1 from public.push_subs where user_id = p_user) then return; end if;
  delete from public.push_tickets where created_at < now() - interval '10 minutes';
  insert into public.push_tickets (user_id, title, href) values (p_user, p_title, p_href) returning id into t;
  perform net.http_post(url := (select value from private.config where key = 'push_url'), body := jsonb_build_object('ticket', t));
exception when others then
  raise warning 'push : %', sqlerrm;
end $$;

create function private.push_notice() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.push(new.user_id, new.title, new.href);
  return null;
end $$;
create trigger notifications_push after insert on public.notifications for each row execute function private.push_notice();

create function public.take_push(p_ticket uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.push_tickets;
begin
  delete from public.push_tickets where id = p_ticket and created_at > now() - interval '10 minutes' returning * into t;
  if t.id is null then return null; end if;
  return jsonb_build_object('title', t.title, 'href', t.href,
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'keys', jsonb_build_object('p256dh', p256dh, 'auth', auth)))
                      from public.push_subs where user_id = t.user_id), '[]'));
end $$;

-- L'adresse d'un appareil est impossible à deviner : la connaître suffit pour l'oublier.
create function public.forget_push(p_endpoint text) returns void language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = p_endpoint
$$;

create function public.save_push(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
begin
  -- Seulement les services de notification connus : le site ne doit pas servir à appeler une adresse au hasard.
  if p_endpoint !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then
    raise exception 'Ce navigateur n''est pas pris en charge';
  end if;
  insert into public.push_subs (endpoint, user_id, p256dh, auth) values (p_endpoint, u, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = u, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  -- Au plus 5 appareils par personne : les plus anciens partent.
  delete from public.push_subs where user_id = u and endpoint not in (select endpoint from public.push_subs where user_id = u order by created_at desc limit 5);
end $$;

-- ───────── Instantané ─────────
-- Un simple signal « va voir », sans le texte, sur un canal que seule la personne peut écouter.
create policy own_signal on realtime.messages for select to authenticated
  using (realtime.topic() = 'user:' || (select auth.uid())::text);

create function private.signal(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'message', 'user:' || p_user::text, true);
exception when others then
  raise warning 'signal : %', sqlerrm;
end $$;

-- ───────── Écrire et lire ─────────
-- La discussion, si la personne en fait partie.
create function private.my_thread(p_thread uuid, u uuid) returns public.threads language plpgsql stable security definer set search_path = '' as $$
declare
  t public.threads;
begin
  select x.* into t from public.threads x join public.shops s on s.id = x.shop_id where x.id = p_thread and (x.buyer_id = u or s.owner_id = u);
  if t.id is null then raise exception 'Discussion introuvable'; end if;
  return t;
end $$;

-- L'acheteur part d'une boutique, les deux peuvent partir d'une commande. Un vendeur n'écrit donc qu'à ses clients.
create function public.open_thread(p_shop uuid default null, p_order uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  o public.orders;
  s public.shops;
  b uuid := u;
  t uuid;
begin
  if p_order is not null then
    select * into o from public.orders where id = p_order;
    select * into s from public.shops where id = o.shop_id;
    if o.id is null or (o.buyer_id is distinct from u and s.owner_id <> u) then raise exception 'Commande introuvable'; end if;
    if o.buyer_id is null then raise exception 'Ce client a supprimé son compte'; end if;
    b := o.buyer_id;
  else
    select * into s from public.shops where id = p_shop and status = 'active';
    if s.id is null then raise exception 'Cette boutique n''est plus en ligne'; end if;
    if s.owner_id = u then raise exception 'C''est ta boutique'; end if;
  end if;
  select id into t from public.threads where buyer_id = b and shop_id = s.id;
  if t is not null then return t; end if;
  perform 1 from public.profiles where id = u for update;
  if p_order is null and (select count(*) from public.threads where buyer_id = u and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Trop de nouvelles discussions aujourd''hui';
  end if;
  insert into public.threads (buyer_id, shop_id) values (b, s.id) on conflict (buyer_id, shop_id) do update set buyer_id = excluded.buyer_id returning id into t;
  return t;
end $$;

create function public.send_message(p_thread uuid, p_body text default '', p_image text default null, p_product uuid default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  t public.threads := private.my_thread(p_thread, u);
  s public.shops;
  seller boolean := t.buyer_id <> u;
  other uuid;
  who text;
  last_other bigint;
  since timestamptz;
  mid bigint;
  txt text := btrim(coalesce(p_body, ''));
begin
  select * into s from public.shops where id = t.shop_id;
  other := case when seller then t.buyer_id else s.owner_id end;
  perform 1 from public.threads where id = t.id for update;
  if t.reported_at is not null then raise exception 'Cette discussion est arrêtée'; end if;
  if s.status = 'suspended' then raise exception 'Cette boutique est suspendue'; end if;
  if exists (select 1 from public.profiles where id = other and blocked) then raise exception 'Ce compte est bloqué'; end if;
  if txt = '' and p_image is null then raise exception 'Écris un message'; end if;
  if char_length(txt) > 1000 then raise exception 'Message trop long'; end if;
  if p_image is not null and p_image !~ ('^' || u || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo non autorisée'; end if;
  if p_product is not null and not exists (select 1 from public.products where id = p_product and shop_id = s.id) then p_product := null; end if;
  if (select count(*) from public.messages where sender_id = u and created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Doucement ! Attends quelques minutes';
  end if;
  select coalesce(max(id), 0) into last_other from public.messages where thread_id = t.id and from_seller <> seller;
  if (select count(*) from public.messages where thread_id = t.id and id > last_other) >= 10 then
    raise exception 'Attends sa réponse avant d''écrire encore';
  end if;
  -- Première réponse du vendeur : depuis quand le client attendait-il ?
  if seller then
    select min(created_at) into since from public.messages where thread_id = t.id and not from_seller
      and id > coalesce((select max(id) from public.messages where thread_id = t.id and from_seller), 0);
  end if;
  insert into public.messages (thread_id, sender_id, from_seller, body, image, product_id, waited)
  values (t.id, u, seller, txt, p_image, p_product, extract(epoch from now() - since)::int) returning id into mid;
  update public.threads set last_at = now(), buyer_seen = case when seller then buyer_seen else mid end, seller_seen = case when seller then mid else seller_seen end where id = t.id;
  -- Les vieux messages s'effacent tout seuls.
  delete from public.messages where thread_id = t.id and created_at < now() - interval '180 days';
  perform private.signal(other);
  -- Une alerte pour une rafale de messages, pas une par phrase.
  if not exists (select 1 from public.messages where thread_id = t.id and sender_id = u and id < mid and created_at > now() - interval '3 minutes'
                 and id > case when seller then t.buyer_seen else t.seller_seen end) then
    who := case when seller then s.shop_name else coalesce((select nullif(name, '') from public.profiles where id = u), 'Un client') end;
    perform private.push(other, who || ' t''a écrit', '/messages/' || t.id);
  end if;
  return mid;
end $$;

create function private.thread_json(t public.threads, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'shopId', s.id, 'selling', t.buyer_id <> u, 'stopped', t.reported_at is not null,
    'name', case when t.buyer_id = u then s.shop_name else coalesce(nullif(b.name, ''), 'Client') end,
    'lastAt', private.ms(t.last_at), 'seen', case when t.buyer_id = u then t.seller_seen else t.buyer_seen end,
    'unread', (select count(*) from public.messages m where m.thread_id = t.id and m.sender_id <> u and m.id > case when t.buyer_id = u then t.buyer_seen else t.seller_seen end),
    'last', (select jsonb_build_object('body', m.body, 'photo', m.image is not null, 'mine', m.sender_id = u) from public.messages m where m.thread_id = t.id order by m.id desc limit 1))
  from public.shops s, public.profiles b where s.id = t.shop_id and b.id = t.buyer_id
$$;

create function public.my_threads() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.thread_json(x.t, auth.uid()) order by x.last_at desc), '[]') from (
    select t, t.last_at from public.threads t join public.shops s on s.id = t.shop_id
    where (t.buyer_id = auth.uid() or s.owner_id = auth.uid()) and t.last_at is not null order by t.last_at desc limit 60) x
$$;

-- Lire marque comme lu.
create function public.read_thread(p_thread uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  t public.threads := private.my_thread(p_thread, u);
  top bigint;
begin
  select coalesce(max(id), 0) into top from public.messages where thread_id = t.id;
  if t.buyer_id = u and t.buyer_seen < top then
    update public.threads set buyer_seen = top where id = t.id;
    perform private.signal((select owner_id from public.shops where id = t.shop_id));
  elsif t.buyer_id <> u and t.seller_seen < top then
    update public.threads set seller_seen = top where id = t.id;
    perform private.signal(t.buyer_id);
  end if;
  return private.thread_json(t, u) || jsonb_build_object('messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.sender_id = u, 'body', m.body,
      'image', m.image, 'productId', m.product_id, 'at', private.ms(m.created_at)) order by m.id)
    from (select * from public.messages where thread_id = t.id order by id desc limit 200) m), '[]'));
end $$;

create function public.report_thread(p_thread uuid, p_why text) returns void language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  t public.threads := private.my_thread(p_thread, u);
begin
  if char_length(btrim(coalesce(p_why, ''))) < 3 then raise exception 'Explique en quelques mots'; end if;
  if t.reported_at is not null then return; end if;
  update public.threads set reported_by = u, reported_at = now(), report = left(btrim(p_why), 300), report_open = true where id = t.id;
  perform private.signal(case when t.buyer_id = u then (select owner_id from public.shops where id = t.shop_id) else t.buyer_id end);
  perform private.notify_admins('Discussion signalée');
end $$;

create function public.admin_threads() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'why', t.report, 'bySeller', t.reported_by is distinct from t.buyer_id, 'buyerId', t.buyer_id, 'buyer', b.name,
      'shopId', s.id, 'shopName', s.shop_name, 'at', private.ms(t.reported_at),
      'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'seller', m.from_seller, 'body', m.body, 'image', m.image, 'at', private.ms(m.created_at)) order by m.id)
                            from (select * from public.messages where thread_id = t.id order by id desc limit 60) m), '[]')) order by t.reported_at desc)
    from public.threads t join public.shops s on s.id = t.shop_id join public.profiles b on b.id = t.buyer_id where t.report_open), '[]');
end $$;

create function public.admin_close_thread(p_thread uuid, p_reopen boolean default false) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.admin();
  update public.threads set report_open = false, reported_at = case when p_reopen then null else reported_at end where id = p_thread and report_open;
  if not found then raise exception 'Discussion introuvable'; end if;
  perform private.log(case when p_reopen then 'Discussion rouverte' else 'Discussion fermée' end, p_thread::text);
end $$;

-- ───────── Photos des messages : dossier privé ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('messages', 'messages', false, 524288, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create function private.chat_photo_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not blocked)
    and (select count(*) < 60 from storage.objects where bucket_id = 'messages' and split_part(name, '/', 1) = auth.uid()::text)
$$;
-- Visible par les deux personnes de la discussion, et par l'admin si elle est signalée.
create function private.sees_photo(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.messages m join public.threads t on t.id = m.thread_id join public.shops s on s.id = t.shop_id
    where m.image = p_name and (auth.uid() in (t.buyer_id, s.owner_id)
      or (t.report_open and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))))
$$;
create policy chat_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'messages' and split_part(name, '/', 1) = auth.uid()::text and private.chat_photo_ok());
create policy chat_select on storage.objects for select to authenticated
  using (bucket_id = 'messages' and (split_part(name, '/', 1) = auth.uid()::text or private.sees_photo(name)));
create policy chat_delete on storage.objects for delete to authenticated
  using (bucket_id = 'messages' and split_part(name, '/', 1) = auth.uid()::text);

-- Après 30 jours, une photo n'est plus utile : le navigateur de celui qui l'a envoyée la supprime.
create function public.old_chat_photos() returns jsonb language sql volatile security definer set search_path = '' as $$
  with x as (update public.messages set image = null, body = case when body = '' then 'Photo effacée après 30 jours' else body end
             where sender_id = auth.uid() and image is not null and created_at < now() - interval '30 days'
               and not exists (select 1 from public.threads t where t.id = thread_id and t.report_open) returning messages.id)
  select coalesce(jsonb_agg(o.name), '[]') from storage.objects o cross join (select count(*) from x) n
  where o.bucket_id = 'messages' and split_part(o.name, '/', 1) = auth.uid()::text and o.created_at < now() - interval '30 days'
$$;

-- ───────── Délai de réponse, sur de vraies réponses des 60 derniers jours ─────────
create function private.reply_minutes(p_shop uuid) returns int language sql stable security definer set search_path = '' as $$
  select case when count(*) >= 5 then ceil(percentile_cont(0.5) within group (order by x.s) / 60)::int end from (
    select extract(epoch from answered_at - created_at) as s from public.orders where shop_id = p_shop and answered_at > now() - interval '60 days'
    union all
    select m.waited from public.messages m join public.threads t on t.id = m.thread_id
    where t.shop_id = p_shop and m.waited is not null and m.created_at > now() - interval '60 days') x
$$;

create or replace function private.shop_json(s public.shops) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'shopName', s.shop_name, 'firstName', s.first_name, 'promo', s.promo, 'bio', s.bio,
    'color', s.color, 'logo', s.logo, 'cover', s.cover,
    'delivery', case when s.delivers then jsonb_build_object('places', to_jsonb(s.delivery_places), 'when', s.delivery_when, 'fee', s.delivery_fee, 'min', s.delivery_min) end,
    'selling', s.selling, 'reply', private.reply_minutes(s.id), 'status', s.status, 'createdAt', private.ms(s.created_at),
    'followers', (select count(*) from public.follows f where f.shop_id = s.id),
    -- Pas de note avant trois personnes : deux amis ne font pas une réputation.
    'rating', (select case when count(*) >= 3 then round(avg(v.rating), 1) end from private.votes(s.id) v),
    'ratings', (select count(*) from private.votes(s.id)),
    -- Au plus une vente comptée par client et par jour.
    'sales', (select count(distinct (coalesce(o.buyer_id, o.id), (o.created_at at time zone 'Africa/Dakar')::date)) from public.orders o where o.shop_id = s.id and o.status = 'done'))
$$;

-- ───────── Droits ─────────
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.photo_quota_ok(), private.chat_photo_ok(), private.sees_photo(text) to authenticated;
revoke all on function public.take_push(uuid), public.forget_push(text), public.save_push(text, text, text), public.open_thread(uuid, uuid),
  public.send_message(uuid, text, text, uuid), public.my_threads(), public.read_thread(uuid), public.report_thread(uuid, text), public.admin_threads(),
  public.admin_close_thread(uuid, boolean), public.old_chat_photos() from public, anon, authenticated;
grant execute on function public.save_push(text, text, text), public.open_thread(uuid, uuid), public.send_message(uuid, text, text, uuid), public.my_threads(),
  public.read_thread(uuid), public.report_thread(uuid, text), public.admin_threads(), public.admin_close_thread(uuid, boolean), public.old_chat_photos() to authenticated;
grant execute on function public.take_push(uuid), public.forget_push(text) to anon, authenticated;

-- L'envoi vers le site (offert par Supabase).
create extension if not exists pg_net;
