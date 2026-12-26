import type { Product, Vendor } from "./types";

/** Dans une rangée de l'accueil (promos, bientôt fini…), une boutique a deux places au plus. */
export function atMost(products: Product[], perShop = 2): Product[] {
  const n = new Map<string, number>();
  return products.filter((p) => {
    const seen = (n.get(p.vendorId) ?? 0) + 1;
    n.set(p.vendorId, seen);
    return seen <= perShop;
  });
}

/**
 * L'ordre du fil de l'accueil. Chaque boutique passe à son tour : personne ne remplit la page à lui seul,
 * et une nouvelle boutique est vue comme les autres. L'ordre des boutiques tourne chaque jour.
 * Quand vient le tour d'une boutique, son produit phare passe d'abord.
 */
export function mix(products: Product[], vendors: Vendor[], at: number): Product[] {
  const queues = vendors
    .map((v) => products.filter((p) => p.vendorId === v.id).sort((a, b) => Number(b.id === v.star) - Number(a.id === v.star) || b.orders - a.orders || b.createdAt - a.createdAt))
    .filter((q) => q.length);
  if (!queues.length) return [];
  const turn = Math.floor(at / 86_400_000) % queues.length;
  const order = [...queues.slice(turn), ...queues.slice(0, turn)];
  const out: Product[] = [];
  for (let i = 0; out.length < products.length && i < 60; i++) for (const q of order) if (q[i]) out.push(q[i]);
  return out;
}
