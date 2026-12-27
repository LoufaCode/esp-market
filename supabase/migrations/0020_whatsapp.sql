-- Une commande arrive : un message WhatsApp au vendeur. Même principe que les mails (0016).
-- Rien ne part tant que private.config n'a pas de ligne « whatsapp_url », ni sans l'accord du vendeur.
alter table public.shops add column wa_alerts boolean not null default false;

create table public.whatsapp_tickets (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index whatsapp_tickets_day on public.whatsapp_tickets (created_at);
alter table public.whatsapp_tickets enable row level security;
revoke all on public.whatsapp_tickets from anon, authenticated;

-- Chaque message coûte un peu d'argent : 20 par boutique et par jour, et un plafond par mois pour tout le site
-- (1000 par défaut, réglable avec la ligne « whatsapp_max »). Au-delà, le mail et le site préviennent toujours.
create function private.whatsapp_new_order() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  link text := (select value from private.config where key = 'whatsapp_url');
  most int;
  t uuid;
begin
  if link is null or not exists (select 1 from public.shops where id = new.shop_id and wa_alerts) then return null; end if;
  most := coalesce((select value from private.config where key = 'whatsapp_max'), '1000')::int;
  delete from public.whatsapp_tickets where created_at < now() - interval '40 days';
  if (select count(*) from public.whatsapp_tickets where shop_id = new.shop_id and created_at > now() - interval '1 day') >= 20
    or (select count(*) from public.whatsapp_tickets where created_at > now() - interval '30 days') >= most then return null; end if;
  insert into public.whatsapp_tickets (shop_id, order_id) values (new.shop_id, new.id) returning id into t;
  perform net.http_post(url := link, body := jsonb_build_object('ticket', t));
  return null;
exception when others then
  -- Un message qui échoue ne bloque jamais une commande.
  raise warning 'whatsapp : %', sqlerrm;
  return null;
end $$;
create trigger orders_whatsapp_new after insert on public.orders for each row execute function private.whatsapp_new_order();

-- Le ticket s'échange une seule fois, dans les 10 minutes. Ni le nom ni le numéro du client n'en sortent.
create function public.take_whatsapp(p_ticket uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.whatsapp_tickets;
begin
  update public.whatsapp_tickets set used_at = now() where id = p_ticket and used_at is null and created_at > now() - interval '10 minutes' returning * into t;
  if t.id is null then return null; end if;
  return (select jsonb_build_object('to', s.whatsapp, 'code', o.code, 'total', o.total,
      'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty) order by i.position), '[]') from public.order_items i where i.order_id = o.id))
    from public.orders o join public.shops s on s.id = o.shop_id join public.profiles p on p.id = s.owner_id
    where o.id = t.order_id and s.wa_alerts and s.status = 'active' and not p.blocked);
end $$;

-- Pour l'interrupteur du vendeur : null tant que le bot est éteint.
create function public.my_whatsapp() returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  if not exists (select 1 from private.config where key = 'whatsapp_url') then return null; end if;
  return s.wa_alerts;
end $$;
create function public.set_whatsapp(p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.shops := private.my_shop();
begin
  update public.shops set wa_alerts = coalesce(p_on, false) where id = s.id;
end $$;

revoke all on function private.whatsapp_new_order(), public.take_whatsapp(uuid), public.my_whatsapp(), public.set_whatsapp(boolean) from public, anon, authenticated;
grant execute on function public.take_whatsapp(uuid) to anon, authenticated;
grant execute on function public.my_whatsapp(), public.set_whatsapp(boolean) to authenticated;
