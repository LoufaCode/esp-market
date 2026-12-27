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

/** Ce que la base répond, dit autrement quand c'est trop technique. */
const PLAIN: Record<string, string> = {
  "Photo invalide": "Cette photo ne passe pas. Choisis-la encore une fois.",
  "Photo non autorisée": "Cette photo ne passe pas. Choisis-la encore une fois.",
  "Image inconnue": "Cette photo ne passe pas. Choisis-la encore une fois.",
  "Statut inconnu": "Ça n'a pas marché. Recharge la page et réessaie.",
  "Quantité invalide": "Vérifie la quantité, puis réessaie.",
  "Numéro WhatsApp invalide": "Vérifie ton numéro WhatsApp : 9 chiffres, comme 77 123 45 67.",
  "Produit introuvable": "Ce produit n'est plus en vente.",
  "Ce navigateur n'est pas pris en charge": "Les notifications ne marchent pas sur cette appli. Ouvre le site dans Chrome ou Safari.",
};

/** Erreur dont le message peut être montré tel quel. */
export class UserError extends Error {}

const LOCAL_USER = "esp-market:local-user";
export const localUser = () => (typeof window === "undefined" ? null : localStorage.getItem(LOCAL_USER));

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  let error: { message: string; code?: string } | null = null;
  let data: unknown = null;
  if (MODE === "supabase") {
    ({ data, error } = await sb().rpc(fn, args));
    // Base pas encore à jour (migration 0024) : la commande part comme avant, sans la clé anti-doublon.
    if (error?.code === "PGRST202" && "p_key" in args) {
      const rest = { ...args };
      delete rest.p_key;
      ({ data, error } = await sb().rpc(fn, rest));
    }
  } else if (MODE === "local") {
    const r = await fetch("/api/local", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fn, args, user: localUser() }),
    });
    ({ data, error } = await r.json());
  } else {
    throw new UserError("Le site est en pause un instant. Réessaie dans quelques minutes.");
  }
  if (error) {
    // P0001 : message écrit par nous dans la base, pour l'utilisateur.
    if (error.code === "P0001") throw new UserError(PLAIN[error.message] ?? error.message);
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
    const send = () => sb().storage.from("photos").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
    let { error } = await send();
    // Réseau qui coupe au retour de la galerie : on retente une fois. « Existe déjà » : le premier envoi était passé.
    if (error && !/row-level/i.test(error.message)) {
      await new Promise((r) => setTimeout(r, 1200));
      ({ error } = await send());
      if (error && /exists|duplicate/i.test(error.message)) error = null;
    }
    if (error) void rpc("photo_trouble", { p_step: "envoi", p_type: blob.type, p_size: blob.size, p_info: `${error.message} | ${navigator.userAgent}` }).catch(() => {});
    if (error) throw new UserError(/row-level/i.test(error.message) ? "Tu ne peux plus envoyer de photo pour le moment. Réessaie demain, ou écris à l'équipe." : "La photo n'est pas partie. Vérifie ta connexion et réessaie.");
  } else {
    await fetch(`/api/local?photo=${encodeURIComponent(path)}`, { method: "POST", body: blob });
  }
  return path;
}

/** Photo d'un message : dossier privé, lisible seulement par les deux personnes. */
export async function uploadChatPhoto(userId: string, blob: Blob) {
  const path = `${userId}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  if (MODE === "supabase") {
    const { error } = await sb().storage.from("messages").upload(path, blob, { contentType: blob.type });
    if (error) throw new UserError("La photo n'est pas partie. Réessaie, ou envoie ton message sans elle.");
  } else await fetch(`/api/local?photo=${encodeURIComponent(path)}`, { method: "POST", body: blob });
  return path;
}

const opened = new Map<string, Promise<string>>();
/** Adresse temporaire de la photo, vide si elle n'est plus là. */
export function chatPhoto(path: string): Promise<string> {
  if (MODE !== "supabase") return Promise.resolve(imageUrl(path));
  let p = opened.get(path);
  if (!p) {
    p = sb()
      .storage.from("messages")
      .createSignedUrl(path, 86400)
      .then(({ data }) => {
        if (!data) opened.delete(path);
        return data?.signedUrl ?? "";
      });
    opened.set(path, p);
  }
  return p;
}

/** Après 30 jours, les photos des messages libèrent la place. */
export async function cleanChatPhotos() {
  if (MODE !== "supabase") return;
  const old = await rpc<string[]>("old_chat_photos");
  if (old.length) await sb().storage.from("messages").remove(old);
}

/** Canal privé : la base refuse d'écouter celui de quelqu'un d'autre. */
export function listen(userId: string, cb: () => void) {
  if (MODE !== "supabase") return () => {};
  const c = sb().channel(`user:${userId}`, { config: { private: true } }).on("broadcast", { event: "message" }, cb);
  void sb()
    .realtime.setAuth()
    .then(() => c.subscribe());
  return () => void sb().removeChannel(c);
}

/** Compte supprimé : ses photos partent aussi, pas seulement ses produits. */
export async function removeAllPhotos(userId: string) {
  if (MODE !== "supabase") return;
  for (const box of ["photos", "messages"]) {
    const { data } = await sb().storage.from(box).list(userId, { limit: 1000 });
    if (data?.length) await sb().storage.from(box).remove(data.map((f) => `${userId}/${f.name}`));
  }
}

/** Ménage : une photo remplacée ou un produit supprimé ne garde pas de place. */
export async function removePhotos(paths: string[]) {
  const mine = paths.filter((p) => !/^(https?:|\/)/.test(p));
  if (MODE === "supabase" && mine.length) await sb().storage.from("photos").remove(mine);
}
