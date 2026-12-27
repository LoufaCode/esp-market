import { categoryOf, normalize } from "./catalog";
import type { Product, Vendor } from "./types";
import { mix } from "./vitrine";

/** Les mots que les gens tapent, et ceux que les vendeurs écrivent. */
const SAME: Record<string, string[]> = {
  bouffe: ["manger"], nourriture: ["manger"], repa: ["manger"], plat: ["manger"], gouter: ["gaufre", "crepe", "beignet", "croquette"],
  habit: ["mode"], vetement: ["mode"], tenue: ["mode"], bijou: ["charm", "bracelet", "collier", "bague", "montre"], accessoire: ["charm", "porte cle", "montre", "sac"],
  autocollant: ["sticker"], sticker: ["autocollant"], basket: ["chaussure", "sneaker"], sneaker: ["basket", "chaussure"],
  telephone: ["tech", "iphone", "chargeur"], electronique: ["tech"], jus: ["boisson"], boire: ["boisson"], coiffure: ["tresse", "beaute"], tresse: ["coiffure"],
  livre: ["fourniture"], cadeau: ["charm", "bouquet", "parfum", "bijou"], creperie: ["crepe"], thieb: ["thiep", "tieb"], thiep: ["thieb", "tieb"], tieb: ["thieb", "thiep"],
};

/**
 * Une lettre en trop ou oubliée : « stiker » trouve « sticker ».
 * Une lettre changée seulement dans un mot long : « crêpe » et « crème » sont deux vrais mots.
 */
function close(a: string, b: string) {
  if (a.length === b.length && a.length < 7) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}

const wordsOf = (q: string) =>
  normalize(q)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    // « chargeurs » trouve « chargeur »
    .map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w));

/** 0 : rien. Plus c'est haut, plus le mot est au bon endroit. */
function score(word: string, name: string, shop: string, rest: string, typo = false): number {
  if (name.split(/[^a-z0-9]+/).some((t) => t.startsWith(word))) return 5;
  if (name.includes(word)) return 4;
  if (shop.includes(word)) return 3;
  if (rest.includes(word)) return 2;
  if (SAME[word]?.some((w) => name.includes(w) || rest.includes(w))) return 1.5;
  return typo && word.length >= 5 && `${name} ${shop}`.split(/[^a-z0-9]+/).some((t) => close(word, t.replace(/[sx]$/, ""))) ? 1 : 0;
}

/** Les produits qui répondent à tous les mots, les meilleurs d'abord. À égalité, les boutiques passent à tour de rôle. */
export function search(s: { products: Product[]; vendors: Vendor[]; at: number }, q: string): Product[] {
  const words = wordsOf(q);
  if (!words.length) return [];
  const shops = new Map(s.vendors.map((v) => [v.id, normalize(`${v.shopName} ${v.firstName}`)]));
  const texts = s.products.map((p) => [normalize(p.name), shops.get(p.vendorId) ?? "", normalize(`${p.description} ${p.category} ${categoryOf(p.category).label}`)] as const);
  // Une faute de frappe n'est supposée que si le mot, tel qu'écrit, ne mène à aucun produit.
  const typo = words.map((w) => !texts.some((t) => score(w, ...t)));
  const found = s.products
    .map((p, i) => {
      const each = words.map((w, k) => score(w, ...texts[i], typo[k]));
      return { p, n: each.includes(0) ? 0 : each.reduce((a, b) => a + b, 0) };
    })
    .filter((x) => x.n);
  return [...new Set(found.map((x) => x.n))]
    .sort((a, b) => b - a)
    .flatMap((n) => mix(found.filter((x) => x.n === n).map((x) => x.p), s.vendors, s.at));
}

const RECENT = "esp-market:recherches";
export function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT) ?? "[]");
  } catch {
    return [];
  }
}
export function saveRecent(q: string | null) {
  try {
    localStorage.setItem(RECENT, JSON.stringify(q === null ? [] : [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5)));
  } catch {
    // navigation privée : on ne retient rien
  }
}
