import { io } from "next/cache";

/** Heure de la requête côté serveur : `io()` la garde hors du rendu statique (Cache Components). */
export async function requestNow(): Promise<number> {
  await io();
  return Date.now();
}
