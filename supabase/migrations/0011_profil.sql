-- Profil de l'acheteur : une photo facultative, un prénom et un numéro qu'il change quand il veut.
alter table public.profiles add column photo text check (char_length(photo) <= 200);

create function public.save_profile(p_name text, p_phone text default '', p_photo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.me();
  nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  ph text := case when btrim(coalesce(p_phone, '')) = '' then null else private.clean_phone(p_phone) end;
  pic text := nullif(btrim(coalesce(p_photo, '')), '');
begin
  if char_length(nm) not between 2 and 60 then raise exception 'Écris ton prénom'; end if;
  perform private.no_ad(nm);
  -- Seulement une image de son propre dossier : ni lien extérieur, ni photo de quelqu'un d'autre.
  if pic is not null and pic !~ ('^' || u::text || '/[0-9a-f-]{36}\.(webp|jpg)$') then raise exception 'Photo invalide'; end if;
  update public.profiles set name = nm, phone = ph, photo = pic where id = u;
end $$;

create or replace function private.order_json(o public.orders, p_seller boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'code', o.code, 'status', o.status, 'total', o.total, 'pickup', o.pickup, 'delivery', o.delivery, 'fee', o.fee, 'note', o.note, 'reason', o.reason,
    'createdAt', private.ms(o.created_at), 'vendorId', o.shop_id,
    'shopName', (select shop_name from public.shops where id = o.shop_id),
    'buyerName', o.buyer_name,
    -- La photo du client : le vendeur de sa commande la voit, pas les autres.
    'buyerPhoto', case when p_seller then (select b.photo from public.profiles b where b.id = o.buyer_id and not b.blocked) end,
    -- Chacun voit le numéro de l'autre, et personne d'autre.
    'phone', case when p_seller then o.buyer_phone else (select whatsapp from public.shops where id = o.shop_id) end,
    'rating', (select rating from public.reviews where order_id = o.id),
    'items', (select jsonb_agg(jsonb_build_object('productId', i.product_id, 'name', i.name, 'price', i.price, 'qty', i.qty,
                'image', (select p.images[1] from public.products p where p.id = i.product_id)) order by i.position)
              from public.order_items i where i.order_id = o.id))
$$;

create or replace function private.thread_json(t public.threads, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'shopId', s.id, 'selling', t.buyer_id <> u, 'stopped', t.reported_at is not null,
    'name', case when t.buyer_id = u then s.shop_name else coalesce(nullif(b.name, ''), 'Client') end,
    'photo', case when t.buyer_id <> u and not b.blocked then b.photo end,
    'lastAt', private.ms(t.last_at), 'seen', case when t.buyer_id = u then t.seller_seen else t.buyer_seen end,
    'unread', (select count(*) from public.messages m where m.thread_id = t.id and m.sender_id <> u and m.id > case when t.buyer_id = u then t.buyer_seen else t.seller_seen end),
    'last', (select jsonb_build_object('body', m.body, 'photo', m.image is not null, 'mine', m.sender_id = u) from public.messages m where m.thread_id = t.id order by m.id desc limit 1))
  from public.shops s, public.profiles b where s.id = t.shop_id and b.id = t.buyer_id
$$;

create or replace function public.admin_threads() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'why', t.report, 'bySeller', t.reported_by is distinct from t.buyer_id, 'buyerId', t.buyer_id, 'buyer', b.name, 'buyerPhoto', b.photo,
      'shopId', s.id, 'shopName', s.shop_name, 'at', private.ms(t.reported_at),
      'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'seller', m.from_seller, 'body', m.body, 'image', m.image, 'at', private.ms(m.created_at)) order by m.id)
                            from (select * from public.messages where thread_id = t.id order by id desc limit 60) m), '[]')) order by t.reported_at desc)
    from public.threads t join public.shops s on s.id = t.shop_id join public.profiles b on b.id = t.buyer_id where t.report_open), '[]');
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
    'user', jsonb_build_object('id', pr.id, 'name', pr.name, 'phone', pr.phone, 'photo', pr.photo, 'admin', pr.role = 'admin', 'blocked', pr.blocked),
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

revoke all on function public.save_profile(text, text, text) from public, anon, authenticated;
grant execute on function public.save_profile(text, text, text) to authenticated;
