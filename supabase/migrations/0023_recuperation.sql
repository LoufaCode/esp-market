-- Supabase refuse set_config pour ce réglage, mais accepte « set local ».
-- Remet les lignes disparues d'une table. Ne modifie et n'efface jamais une ligne présente, et ne prévient personne.
create or replace function private.backup_restore(p_backup bigint, p_table text) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := (select data -> p_table from private.backups where id = p_backup);
  cols text;
  n bigint;
begin
  if d is null or left(p_table, 1) = '_' then raise exception 'Rien pour « % » dans cette sauvegarde.', p_table; end if;
  select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns
    where table_schema = 'public' and table_name = p_table and is_generated = 'NEVER';
  execute 'set local session_replication_role = replica';
  execute format('insert into public.%I (%s) overriding system value select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing', p_table, cols, cols, p_table) using d;
  get diagnostics n = row_count;
  execute 'set local session_replication_role = origin';
  return n;
end $$;
