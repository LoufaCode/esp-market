import type { CategoryId, Product, Vendor } from "./types";

export const CATEGORIES: { id: CategoryId; label: string; photo: string }[] = [
  { id: "manger", label: "Manger", photo: "/demo/fataya.webp" },
  { id: "boissons", label: "Boissons", photo: "/demo/bissap.webp" },
  { id: "impression", label: "Impression", photo: "/demo/impression.webp" },
  { id: "fournitures", label: "Fournitures", photo: "/demo/reliure.webp" },
  { id: "mode", label: "Mode", photo: "/demo/tote.webp" },
  { id: "tech", label: "Tech", photo: "/demo/chargeur.webp" },
  { id: "services", label: "Cours", photo: "/demo/cours.webp" },
];

export const isCategory = (x: unknown): x is CategoryId => CATEGORIES.some((c) => c.id === x);
export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const SHOP_COLORS = ["#ff6b1a", "#d6336c", "#1c64f2", "#2e8540", "#7048e8", "#b7791f", "#282828"];

/** Seuil sous lequel on n'affiche pas un compteur public (évite de faire passer 1 clic pour une tendance). */
export const PUBLIC_COUNT_MIN = 5;

/**
 * Un produit est commandable maintenant si le produit est disponible, sa limite horaire non dépassée,
 * et la boutique ouverte et validée. Même règle que la fonction SQL product_is_live.
 */
export function isLive(p: Pick<Product, "available" | "until" | "hidden">, v: Pick<Vendor, "selling" | "status"> | undefined, now: number) {
  if (!p.available || p.hidden) return false;
  if (p.until && new Date(p.until).getTime() <= now) return false;
  return v ? v.selling && v.status === "approved" : true;
}

/** Afficher l'urgence « plus que N » seulement si le vendeur a mis le stock à jour récemment. */
export const lowStock = (p: Pick<Product, "stock" | "stockFresh">) => p.stock !== null && p.stockFresh && p.stock > 0 && p.stock <= 5;

export const formatPrice = (x: number) => `${x.toLocaleString("fr-FR").replace(/[\u00a0\u202f]/g, " ")} FCFA`;

export const discount = (pr: Pick<Product, "price" | "oldPrice">) =>
  pr.oldPrice && pr.oldPrice > pr.price ? Math.round((1 - pr.price / pr.oldPrice) * 100) : 0;

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

export function waLink(vd: Pick<Vendor, "firstName" | "whatsapp">, pr?: Pick<Product, "name" | "price">) {
  const text = pr
    ? `Salut ${vd.firstName}, je viens d'ESP Market. Je voudrais : ${pr.name} (${formatPrice(pr.price)}).`
    : `Salut ${vd.firstName}, je viens d'ESP Market.`;
  return `https://wa.me/${vd.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function slugify(s: string) {
  return normalize(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40)
    .replace(/-$/, "");
}

export function initials(name: string) {
  return name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

/** Couleur de texte lisible (contraste ≥ 4,5:1) sur la couleur d'une boutique : blanc ou bleu nuit. */
export function readableOn(hex: string): string {
  const lum = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const n = parseInt(hex.replace("#", ""), 16);
  const L = 0.2126 * lum(((n >> 16) & 255) / 255) + 0.7152 * lum(((n >> 8) & 255) / 255) + 0.0722 * lum((n & 255) / 255);
  return (1.05 / (L + 0.05)) >= 4.5 ? "#ffffff" : "#0f1a3c";
}
