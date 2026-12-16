import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, assertSupabaseEnv } from "../env";

/** Client lié à la session de la personne (cookies) : la RLS s'applique avec ses droits. */
export async function createClient() {
  assertSupabaseEnv();
  const store = await cookies();
  // Le client lit l'heure (expiration de session) : on le garde hors du pré-rendu.
  await io();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Appelé depuis un composant serveur : le proxy rafraîchit la session.
        }
      },
    },
  });
}
