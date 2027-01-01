/** Décembre : Jaay met son bonnet et l'accueil propose des idées cadeaux. Ça s'arrête tout seul. */
export function isNoel(at: number) {
  return new Date(at).getUTCMonth() === 11; // Dakar est à l'heure UTC
}

/** Les vœux restent jusqu'au 10 janvier : les cours reprennent le 4, tout le monde doit les voir. */
export function isNewYear(at: number) {
  const d = new Date(at);
  return d.getUTCMonth() === 0 && d.getUTCDate() <= 10;
}
