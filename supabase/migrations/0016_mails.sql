-- Quatre mails : bienvenue (nouveau compte), nouvelle commande (vendeur), réponse à la commande (client), boutique en ligne (vendeur).
-- Rien ne part tant que private.config n'a pas de ligne « mail_url ». Même principe que les notifications :
-- la base donne au site un ticket à usage unique, aucun mot de passe à partager.
create table public.mail_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('welcome', 'new_order', 'order_status', 'shop_live')),
  ref uuid not null,
  status text,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index mail_tickets_user on public.mail_tickets (user_id, created_at desc);
alter table public.mail_tickets enable row level security;
revoke all on public.mail_tickets from anon, authenticated;

-- Un mail qui échoue ne doit jamais bloquer une commande.
create function private.mail(p_user uuid, p_kind text, p_ref uuid, p_status text default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  link text := (select value from private.config where key = 'mail_url');
  t uuid;
begin
  if link is null or p_user is null then return; end if;
  delete from public.mail_tickets where created_at < now() - interval '2 days';
  -- Vingt mails par personne et par jour au plus : une rafale de fausses commandes ne remplit pas une boîte.
  if (select count(*) from public.mail_tickets where user_id = p_user and created_at > now() - interval '1 day') >= 20 then return; end if;
  insert into public.mail_tickets (user_id, kind, ref, status) values (p_user, p_kind, p_ref, p_status) returning id into t;
  perform net.http_post(url := link, body := jsonb_build_object('ticket', t));
exception when others then
  raise warning 'mail : %', sqlerrm;
end $$;

create function private.mail_new_order() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.mail((select owner_id from public.shops where id = new.shop_id), 'new_order', new.id);
  return null;
end $$;
create trigger orders_mail_new after insert on public.orders for each row execute function private.mail_new_order();

create function private.mail_order_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.mail(new.buyer_id, 'order_status', new.id, new.status);
  return null;
end $$;
create trigger orders_mail_status after update of status on public.orders for each row
  when (old.status is distinct from new.status and new.status in ('accepted', 'ready', 'declined')) execute function private.mail_order_status();

create function private.mail_shop_live() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.mail(new.owner_id, 'shop_live', new.id);
  return null;
end $$;
create trigger shops_mail_live after update of status on public.shops for each row
  when (old.status = 'pending' and new.status = 'active') execute function private.mail_shop_live();

create function private.mail_welcome() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.mail(new.id, 'welcome', new.id);
  return null;
end $$;
create trigger profiles_mail_welcome after insert on public.profiles for each row execute function private.mail_welcome();

-- Le ticket s'échange une seule fois, dans les 10 minutes.
create function public.take_mail(p_ticket uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.mail_tickets;
  o public.orders;
  s public.shops;
  dest text;
begin
  update public.mail_tickets set used_at = now() where id = p_ticket and used_at is null and created_at > now() - interval '10 minutes' returning * into t;
  if t.id is null then return null; end if;
  select to_jsonb(u) ->> 'email' into dest from auth.users u join public.profiles p on p.id = u.id where u.id = t.user_id and not p.blocked;
  if dest is null then return null; end if;
  if t.kind = 'welcome' then
    -- Trois produits en vente, de trois boutiques différentes, au hasard.
    return jsonb_build_object('to', dest, 'kind', t.kind, 'name', (select name from public.profiles where id = t.user_id),
      'products', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'price', x.price, 'image', x.images[1])), '[]') from (
        select * from (
          select distinct on (p.shop_id) p.id, p.name, p.price, p.images from public.products p join public.shops b on b.id = p.shop_id
          where b.status = 'active' and b.selling and p.available and not p.hidden and coalesce(p.stock, 1) > 0 and cardinality(p.images) > 0
          order by p.shop_id, (p.id = b.star_product) desc nulls last, random()) d
        order by random() limit 3) x));
  end if;
  if t.kind = 'shop_live' then
    select * into s from public.shops where id = t.ref;
    return jsonb_build_object('to', dest, 'kind', t.kind, 'shop', s.shop_name, 'slug', s.slug);
  end if;
  select * into o from public.orders where id = t.ref;
  if o.id is null then return null; end if;
  select * into s from public.shops where id = o.shop_id;
  return jsonb_build_object('to', dest, 'kind', t.kind, 'status', t.status, 'shop', s.shop_name, 'buyer', o.buyer_name, 'code', o.code,
    'total', o.total, 'pickup', o.pickup, 'reason', o.reason,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty) order by i.position), '[]') from public.order_items i where i.order_id = o.id));
end $$;

revoke all on function private.mail(uuid, text, uuid, text), private.mail_new_order(), private.mail_order_status(), private.mail_shop_live(), private.mail_welcome() from public, anon, authenticated;
revoke all on function public.take_mail(uuid) from public, anon, authenticated;
grant execute on function public.take_mail(uuid) to anon, authenticated;
