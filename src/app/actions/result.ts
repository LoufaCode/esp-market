export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fields?: Record<string, string> };

/** Traduit une erreur Postgres/Supabase en message compréhensible (jamais le détail technique). */
export function friendly(error: { code?: string; message?: string } | null | undefined, fallback = "Ça n'a pas marché. Réessaie dans un instant."): string {
  if (!error) return fallback;
  if (error.code === "P0001" || error.code === "22023") return error.message ?? fallback;
  if (error.code === "42501") return "Tu n'as pas le droit de faire ça (compte suspendu ou ce n'est pas ta boutique).";
  if (error.code === "23505") return "Ça existe déjà.";
  if (error.code === "23514") return "Une des valeurs n'est pas acceptée.";
  if (/fetch failed|network/i.test(error.message ?? "")) return "Pas de connexion au serveur. Vérifie ton réseau et réessaie.";
  return fallback;
}
