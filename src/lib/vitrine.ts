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

/** Le même article publié dans plusieurs rayons n'a qu'une place sur l'accueil : la première publiée. */
export function once(products: Product[]): Product[] {
  const first = new Map<string, Product>();
  const key = (p: Product) => `${p.vendorId} ${p.name.trim().toLowerCase().replace(/\s+/g, " ")} ${p.price}`;
  for (const p of products) {
    const seen = first.get(key(p));
    if (!seen || p.createdAt < seen.createdAt) first.set(key(p), p);
  }
  return products.filter((p) => first.get(key(p)) === p);
}

/** Les plus récents, une boutique après l'autre : tout republier le même jour ne prend pas toute la tête. */
export function newest(products: Product[]): Product[] {
  const turn = new Map<string, number>();
  return [...products]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((p) => {
      const n = turn.get(p.vendorId) ?? 0;
      turn.set(p.vendorId, n + 1);
      return { p, n };
    })
    .sort((a, b) => a.n - b.n || b.p.createdAt - a.p.createdAt)
    .map((x) => x.p);
}

/**
 * « Ouvert en ce moment » : une autre boutique passe devant toutes les dix minutes.
 * À chaque tour complet, l'ordre est retiré au sort, donc chacune est première aussi souvent que les autres.
 */
export function fair<T extends { id: string }>(shops: T[], at: number): T[] {
  const n = shops.length;
  if (n < 2) return shops;
  const slot = Math.floor(at / 600_000);
  let seed = (Math.floor(slot / n) + 1) * 2654435761;
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = [...shops].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const first = slot % n;
  return [...order.slice(first), ...order.slice(0, first)];
}

/** Une boutique montre quelques produits par boîte ; le reste s'ouvre d'une carte « Voir plus » vers sa page. */
export function fold(products: Product[], perShop = 3): { items: Product[]; more: { vendorId: string; hidden: Product[] }[] } {
  const items = atMost(products, perShop);
  const more: { vendorId: string; hidden: Product[] }[] = [];
  for (const p of products) {
    if (items.includes(p)) continue;
    const m = more.find((x) => x.vendorId === p.vendorId);
    if (m) m.hidden.push(p);
    else more.push({ vendorId: p.vendorId, hidden: [p] });
  }
  // Un seul produit caché : la carte prendrait sa place pour rien, on le montre.
  const alone = more.filter((m) => m.hidden.length === 1).flatMap((m) => m.hidden);
  return { items: products.filter((p) => items.includes(p) || alone.includes(p)), more: more.filter((m) => m.hidden.length > 1) };
}
