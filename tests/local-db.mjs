// Une vraie base PostgreSQL en mémoire avec les vraies migrations.
// Sert aux tests et au développement sans Supabase (jamais en production).
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Le strict nécessaire de ce que Supabase fournit. */
const SUPABASE = `
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  grant usage on schema public, auth, storage to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on storage.objects to authenticated;
`;

export async function createDb(root = process.cwd()) {
  const db = new PGlite();
  await db.exec(SUPABASE);
  for (const f of ["0001_base", "0002_fonctions", "0003_logo_et_regles", "0004_rayons", "0005_apporter_avis_chiffres", "0006_abus", "0007_video"]) await db.exec(readFileSync(join(root, "supabase", "migrations", `${f}.sql`), "utf8"));
  return db;
}

/** Exécute une requête comme le ferait le navigateur de cette personne (null = visiteur). */
export async function runAs(db, user, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query(sql, params)).rows;
  });
}

export async function callRpc(db, user, fn, args = {}) {
  if (!/^[a-z_]+$/.test(fn) || Object.keys(args).some((k) => !/^[a-z_]+$/.test(k))) throw new Error("Nom invalide");
  const keys = Object.keys(args);
  const values = Object.values(args).map((v) => (v && typeof v === "object" ? JSON.stringify(v) : v));
  const [row] = await runAs(db, user, `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as r`, values);
  return row.r;
}
