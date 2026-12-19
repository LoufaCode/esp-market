/** Décembre, jusqu'au 1er janvier compris : Jaay met son bonnet et l'accueil propose des idées cadeaux. Ça s'arrête tout seul. */
export function isNoel(at: number) {
  const d = new Date(at); // Dakar est à l'heure UTC
  return d.getUTCMonth() === 11 || (d.getUTCMonth() === 0 && d.getUTCDate() === 1);
}
