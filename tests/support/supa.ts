import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadEnv } from "./env";

loadEnv();
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SECRET = process.env.SUPABASE_SECRET_KEY!;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

/** Client « service » : réservé aux préparations de test (jamais utilisé côté navigateur). */
export const service = () => createClient(URL, SECRET, opts);
export const anon = () => createClient(URL, ANON, opts);

export type TestUser = { id: string; email: string; client: SupabaseClient };

/** Crée un compte confirmé et renvoie un client connecté avec ses droits (RLS). */
export async function newUser(tag: string): Promise<TestUser> {
  const email = `${tag}-${randomUUID().slice(0, 8)}@test.local`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await service().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const client = createClient(URL, ANON, opts);
  const { error: e2 } = await client.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  return { id: data.user.id, email, client };
}

export async function makeAdmin(u: TestUser) {
  const { error } = await service().from("profiles").update({ role: "admin" }).eq("id", u.id);
  if (error) throw error;
}

export const shopInput = (name: string) => ({
  slug: `${name}-${randomUUID().slice(0, 6)}`,
  shop_name: `Boutique ${name}`,
  first_name: "Test",
  whatsapp: "221771234567",
  color: "#ff6b1a",
  consent_at: new Date().toISOString(),
});

export const productInput = (vendorId: string, extra: Record<string, unknown> = {}) => ({
  vendor_id: vendorId,
  name: "Produit test",
  price: 500,
  category: "manger",
  ...extra,
});
