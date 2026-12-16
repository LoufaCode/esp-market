import { io } from "next/cache";
/** Dakar vit à UTC+0 toute l'année (pas d'heure d'été). On garde le calcul explicite. */
export const TZ = "Africa/Dakar";

/** « 14:00 » aujourd'hui à Dakar → ISO. Si l'heure est déjà passée, renvoie null (rien à afficher). */
export function untilFromTime(hhmm: string, now = new Date()): string | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const d = new Date(`${day}T${m[1]}:${m[2]}:00Z`); // UTC+0
  return d.getTime() > now.getTime() ? d.toISOString() : null;
}

/** ISO → « 14:00 » (heure de Dakar), pour pré-remplir un champ. */
export function timeFromUntil(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

/** ISO → « 14 h » ou « 12 h 30 ». */
export function formatUntil(iso: string): string {
  const [h, m] = timeFromUntil(iso).split(":");
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

/** Heure de la requête côté serveur : `io()` la garde hors du rendu statique. */
export async function requestNow(): Promise<number> {
  await io();
  return Date.now();
}
