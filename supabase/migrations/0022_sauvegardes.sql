-- Une copie de la base chaque nuit : 14 jours gardés ici, et un envoi vers Google Drive s'il est relié.
-- Aucune de ces fonctions n'est appelable depuis le site : tout part de la base, rien n'y entre.
create table private.backups (
  id bigint generated always as identity primary key,
  made_at timestamptz not null default now(),
  data jsonb not null
);
alter table private.backups enable row level security;
revoke all on private.backups from public, anon, authenticated;

-- Laissés de côté : les réglages secrets (private.config), les abonnements aux notifications et les tickets d'envoi.
create function private.backup_data() returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t text;
  r jsonb;
  d jsonb := '{}';
begin
  for t in select tablename::text from pg_catalog.pg_tables
    where schemaname = 'public' and tablename not in ('push_subs', 'push_tickets', 'mail_tickets', 'whatsapp_tickets') order by 1
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x', t) into r;
    d := d || jsonb_build_object(t, r);
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'raw_user_meta_data', u.raw_user_meta_data, 'raw_app_meta_data', u.raw_app_meta_data)), '[]')
    into r from auth.users u;
  d := d || jsonb_build_object('_comptes', r);
  select coalesce(jsonb_agg(jsonb_build_object('bucket', o.bucket_id, 'name', o.name)), '[]')
    into r from storage.objects o join storage.buckets b on b.id = o.bucket_id where b.public;
  return d || jsonb_build_object('_photos', r);
end $$;

create function private.backup_now() returns bigint language plpgsql security definer set search_path = '' as $$
declare
  link text := (select value from private.config where key = 'backup_url');
  d jsonb := private.backup_data();
  n bigint;
begin
  insert into private.backups (data) values (d) returning id into n;
  -- Les 3 dernières restent toujours, même si les sauvegardes se sont arrêtées longtemps.
  delete from private.backups where made_at < now() - interval '14 days'
    and id not in (select id from private.backups order by id desc limit 3);
  if link is not null then
    begin
      -- Les discussions privées et les visites ne sortent pas de la base.
      perform net.http_post(url := link, body := jsonb_build_object(
        'key', (select value from private.config where key = 'backup_key'),
        'data', d - array['messages', 'threads', 'contact_reads', 'visits', 'product_views']), timeout_milliseconds := 60000);
    exception when others then raise warning 'sauvegarde vers Drive : %', sqlerrm;
    end;
  end if;
  return n;
end $$;

-- Relie Drive, puis envoie une première copie.
create function private.backup_connect(p_url text, p_key text) returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if p_url !~ '^https://script\.google\.com/([a-z0-9./]+/)?macros/s/[A-Za-z0-9_-]+/exec$' then raise exception 'Cette adresse n''est pas celle du script (elle finit par /exec).'; end if;
  if length(coalesce(p_key, '')) < 32 then raise exception 'La clé est trop courte.'; end if;
  delete from private.config where key in ('backup_url', 'backup_key');
  insert into private.config (key, value) values ('backup_url', p_url), ('backup_key', p_key);
  return private.backup_now();
end $$;

-- Remet les lignes disparues d'une table. Ne modifie et n'efface jamais une ligne présente, et ne prévient personne.
create function private.backup_restore(p_backup bigint, p_table text) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := (select data -> p_table from private.backups where id = p_backup);
  cols text;
  n bigint;
begin
  if d is null or left(p_table, 1) = '_' then raise exception 'Rien pour « % » dans cette sauvegarde.', p_table; end if;
  select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns
    where table_schema = 'public' and table_name = p_table and is_generated = 'NEVER';
  perform set_config('session_replication_role', 'replica', true);
  execute format('insert into public.%I (%s) overriding system value select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing', p_table, cols, cols, p_table) using d;
  get diagnostics n = row_count;
  perform set_config('session_replication_role', 'origin', true);
  return n;
end $$;

revoke all on function private.backup_data(), private.backup_now(), private.backup_connect(text, text), private.backup_restore(bigint, text) from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('sauvegarde', '0 3 * * *', 'select private.backup_now()');
