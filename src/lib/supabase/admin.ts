import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, assertSupabaseEnv } from "../env";

/**
 * Client avec la clé secrète. Réservé à trois usages serveur : compteurs anonymes dédupliqués,
 * demandes « Je cherche » et suppression de compte. Jamais importé côté navigateur.
 */
export function createAdminClient() {
  assertSupabaseEnv();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Configuration manquante : SUPABASE_SECRET_KEY (voir .env.example).");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
