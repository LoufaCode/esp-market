import type { Product, Vendor } from "./types";

/**
 * L'ordre du fil de l'accueil. Chaque boutique passe à son tour : personne ne remplit la page à lui seul,
 * et une nouvelle boutique est vue comme les autres. L'ordre des boutiques tourne chaque jour.
 */
export function mix(products: Product[], vendors: Vendor[], at: number): Product[] {
  const queues = vendors
    .map((v) => products.filter((p) => p.vendorId === v.id).sort((a, b) => b.orders - a.orders || b.createdAt - a.createdAt))
    .filter((q) => q.length);
  if (!queues.length) return [];
  const turn = Math.floor(at / 86_400_000) % queues.length;
  const order = [...queues.slice(turn), ...queues.slice(0, turn)];
  const out: Product[] = [];
  for (let i = 0; out.length < products.length && i < 60; i++) for (const q of order) if (q[i]) out.push(q[i]);
  return out;
}
