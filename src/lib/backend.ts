/**
 * Le seul endroit qui parle à la base.
 * - En ligne : Supabase (fonctions SQL de supabase/migrations).
 * - En développement sans clés : les mêmes fonctions SQL, dans une base locale (/api/local).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export const MODE: "supabase" | "local" | "absent" = URL && KEY ? "supabase" : process.env.NODE_ENV === "development" ? "local" : "absent";

let client: SupabaseClient | undefined;
function sb() {
  client ??= createClient(URL!, KEY!, { auth: { flowType: "pkce" } });
  return client;
}

/** Erreur dont le message peut être montré tel quel. */
export class UserError extends Error {}

const LOCAL_USER = "esp-market:local-user";
export const localUser = () => (typeof window === "undefined" ? null : localStorage.getItem(LOCAL_USER));

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  let error: { message: string; code?: string } | null = null;
  let data: unknown = null;
  if (MODE === "supabase") {
    ({ data, error } = await sb().rpc(fn, args));
  } else if (MODE === "local") {
    const r = await fetch("/api/local", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fn, args, user: localUser() }),
    });
    ({ data, error } = await r.json());
  } else {
    throw new UserError("Le site n'est pas encore relié à sa base de données");
  }
  if (error) {
    // P0001 : message écrit par nous dans la base, pour l'utilisateur.
    if (error.code === "P0001") throw new UserError(error.message);
    if (error.code !== "42501") console.error(`[${fn}]`, error.message);
    throw new Error(error.message);
  }
  return data as T;
}

/** Sans session, inutile de demander « mes données » : la base refuserait. */
export async function hasSession() {
  return MODE !== "supabase" || !!(await sb().auth.getSession()).data.session;
}

/** Retient d'où l'on vient : Google ramène sur /connexion, qui renvoie à la bonne page. */
export async function signIn(next: string) {
  const to = `${window.location.origin}/connexion?next=${encodeURIComponent(next)}`;
  const { error } = await sb().auth.signInWithOAuth({ provider: "google", options: { redirectTo: to } });
  if (error) throw new UserError("La connexion Google n'a pas marché. Réessaie.");
}

export function signInLocal(id: string) {
  localStorage.setItem(LOCAL_USER, id);
}

export async function signOut() {
  if (MODE === "supabase") await sb().auth.signOut();
  else localStorage.removeItem(LOCAL_USER);
}

/** Prévient quand la personne se connecte ou se déconnecte (y compris au retour de Google). */
export function onAuth(cb: () => void) {
  if (MODE !== "supabase") return () => {};
  // setTimeout : Supabase déconseille de rappeler son client depuis ce signal.
  const { data } = sb().auth.onAuthStateChange((e) => {
    if (e !== "TOKEN_REFRESHED") setTimeout(cb, 0);
  });
  return () => data.subscription.unsubscribe();
}

export function imageUrl(path: string | null | undefined) {
  if (!path) return "";
  if (/^(https?:|blob:|\/)/.test(path)) return path;
  return MODE === "local" ? `/api/local?photo=${encodeURIComponent(path)}` : `${URL}/storage/v1/object/public/photos/${path}`;
}

export async function uploadPhoto(userId: string, blob: Blob) {
  const path = `${userId}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  if (MODE === "supabase") {
    const { error } = await sb().storage.from("photos").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
    if (error) throw new UserError("La photo n'est pas partie. Vérifie ta connexion et réessaie.");
  } else {
    await fetch(`/api/local?photo=${encodeURIComponent(path)}`, { method: "POST", body: blob });
  }
  return path;
}

/** Compte supprimé : ses photos partent aussi, pas seulement ses produits. */
export async function removeAllPhotos(userId: string) {
  if (MODE !== "supabase") return;
  const { data } = await sb().storage.from("photos").list(userId, { limit: 1000 });
  if (data?.length) await sb().storage.from("photos").remove(data.map((f) => `${userId}/${f.name}`));
}

/** Ménage : une photo remplacée ou un produit supprimé ne garde pas de place. */
export async function removePhotos(paths: string[]) {
  const mine = paths.filter((p) => !/^(https?:|\/)/.test(p));
  if (MODE === "supabase" && mine.length) await sb().storage.from("photos").remove(mine);
}
