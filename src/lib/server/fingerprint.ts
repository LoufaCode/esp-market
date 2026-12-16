import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "espm_vid";

/** Adresse IP vue par l'hébergeur (Vercel remplit x-forwarded-for). Sert seulement à limiter les abus. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

/**
 * Empreinte anonyme renouvelée chaque jour : sert à dédupliquer vues, contacts et demandes
 * sans stocker d'identifiant réutilisable (aucune adresse IP n'est enregistrée en clair).
 */
export async function anonymousFingerprint(canSetCookie: boolean): Promise<string> {
  const store = await cookies();
  let id = store.get(COOKIE)?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = randomUUID();
    if (canSetCookie) {
      store.set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 365 * 24 * 3600, path: "/" });
    } else {
      id = `ip:${await clientIp()}`;
    }
  }
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.SUPABASE_SECRET_KEY ?? "dev";
  return createHash("sha256").update(`${id}|${day}|${salt}`).digest("hex").slice(0, 40);
}

export function hashKey(x: string): string {
  return createHash("sha256").update(`${x}|${process.env.SUPABASE_SECRET_KEY ?? "dev"}`).digest("hex").slice(0, 40);
}

/** Chemin de retour sûr après connexion (jamais un autre site). */
export function safeNext(next: unknown, fallback = "/"): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
