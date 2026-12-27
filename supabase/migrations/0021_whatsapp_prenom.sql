-- Le message WhatsApp salue le vendeur par son prénom. Le reste ne change pas (0020).
create or replace function public.take_whatsapp(p_ticket uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.whatsapp_tickets;
begin
  update public.whatsapp_tickets set used_at = now() where id = p_ticket and used_at is null and created_at > now() - interval '10 minutes' returning * into t;
  if t.id is null then return null; end if;
  return (select jsonb_build_object('to', s.whatsapp, 'name', s.first_name, 'code', o.code, 'total', o.total,
      'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty) order by i.position), '[]') from public.order_items i where i.order_id = o.id))
    from public.orders o join public.shops s on s.id = o.shop_id join public.profiles p on p.id = s.owner_id
    where o.id = t.order_id and s.wa_alerts and s.status = 'active' and not p.blocked);
end $$;
