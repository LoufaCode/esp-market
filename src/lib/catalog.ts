import { PHOTOS, type PhotoId } from "./photos";
import type { CategoryId, Product, Vendor } from "./types";

export const CATEGORIES: { id: CategoryId; label: string; photo: PhotoId }[] = [
  { id: "manger", label: "Manger", photo: "fataya" },
  { id: "boissons", label: "Boissons", photo: "bissap" },
  { id: "impression", label: "Impression", photo: "impression" },
  { id: "fournitures", label: "Fournitures", photo: "reliure" },
  { id: "mode", label: "Mode", photo: "tote" },
  { id: "tech", label: "Tech", photo: "chargeur" },
  { id: "services", label: "Cours", photo: "cours" },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
export const photo = (id: PhotoId) => PHOTOS[id].src;

export const SHOP_COLORS = ["#ff6b1a", "#d6336c", "#1c64f2", "#2e8540", "#7048e8", "#b7791f", "#282828"];

const day = 24 * 3600 * 1000;
const t0 = Date.UTC(2026, 11, 1);

const v = (x: Omit<Vendor, "createdAt" | "selling"> & { selling?: boolean }, i: number): Vendor => ({
  selling: true,
  createdAt: t0 + i * day,
  ...x,
});

export const SEED_VENDORS: Vendor[] = [
  { id: "v-aissatou", slug: "madd-and-co", shopName: "Madd & Co", firstName: "Aïssatou", promo: "DIC1 Informatique", bio: "Madd et jus frais, tous les midis.", whatsapp: "221770000001", color: "#ff6b1a", baseFollowers: 64 },
  { id: "v-mame", slug: "chez-mame", shopName: "Chez Mame", firstName: "Mame Diarra", promo: "DUT2 Gestion", bio: "Fataya, nems et thiakry faits le matin.", whatsapp: "221770000002", color: "#d6336c", baseFollowers: 41 },
  { id: "v-ibrahima", slug: "print-express", shopName: "Print Express", firstName: "Ibrahima", promo: "DIT1 Génie civil", bio: "Impression, reliure et scan.", whatsapp: "221770000003", color: "#1c64f2", baseFollowers: 88 },
  { id: "v-fatou", slug: "fatou-style", shopName: "Fatou Style", firstName: "Fatou", promo: "DIC2 Télécoms", bio: "Sacs en wax et bijoux faits main.", whatsapp: "221770000004", color: "#7048e8", baseFollowers: 37 },
  { id: "v-moussa", slug: "tech-campus", shopName: "Tech Campus", firstName: "Moussa", promo: "L3 Réseaux", bio: "Chargeurs, écouteurs, calculatrices.", whatsapp: "221770000005", color: "#2e8540", baseFollowers: 52 },
  { id: "v-khady", slug: "khady-cours", shopName: "Khady Cours", firstName: "Khady", promo: "DIC3 Génie civil", bio: "Cours de RDM et de maths.", whatsapp: "221770000006", color: "#b7791f", baseFollowers: 29 },
  { id: "v-cheikh", slug: "cafe-touba-cheikh", shopName: "Café Touba Cheikh", firstName: "Cheikh", promo: "DIT2 Électromécanique", bio: "Café Touba chaud, le matin.", whatsapp: "221770000007", color: "#282828", baseFollowers: 46, selling: false },
].map(v);

let n = 0;
const p = (x: Omit<Product, "id" | "createdAt" | "views" | "waiting" | "image"> & { pic: PhotoId; waiting?: number }): Product => {
  const { pic, ...rest } = x;
  n += 1;
  const gallery = [2, 3].map((k) => `${pic}-${k}`).filter((k): k is PhotoId => k in PHOTOS).map(photo);
  if (pic === "madd") gallery.push(photo("madd-pulpe"));
  return { id: `p-${n}`, createdAt: t0 + n * 3600 * 1000, views: x.orders * 6 + 14, waiting: 0, image: photo(pic), gallery, ...rest };
};

export const SEED_PRODUCTS: Product[] = [
  p({ vendorId: "v-aissatou", name: "Madd sucre-sel-piment", price: 200, category: "manger", pic: "madd", description: "Un madd entier, assaisonné comme tu veux.", available: true, until: "14:00", orders: 23 }),
  p({ vendorId: "v-aissatou", name: "Jus de madd 33 cl", price: 300, category: "boissons", pic: "jus-madd", description: "Jus de madd maison, bien frais.", available: true, until: "14:00", stock: 6, orders: 31 }),
  p({ vendorId: "v-aissatou", name: "Jus de bissap 33 cl", price: 250, category: "boissons", pic: "bissap", description: "Bissap rouge à la menthe.", available: true, orders: 12 }),
  p({ vendorId: "v-aissatou", name: "Jus de bouye 33 cl", price: 300, category: "boissons", pic: "bouye", description: "Pain de singe onctueux.", available: false, orders: 8, waiting: 5 }),
  p({ vendorId: "v-mame", name: "Fataya viande (x3)", price: 300, category: "manger", pic: "fataya", description: "Trois fataya avec la sauce.", available: true, until: "12:30", orders: 27 }),
  p({ vendorId: "v-mame", name: "Beignets et fataya", price: 500, category: "manger", pic: "beignets", description: "Assiette de beignets et de petits fataya.", available: true, orders: 16 }),
  p({ vendorId: "v-mame", name: "Thiakry 25 cl", price: 300, category: "manger", pic: "thiakry", description: "Thiakry crémeux.", available: true, stock: 4, orders: 15 }),
  p({ vendorId: "v-mame", name: "Nems (x4)", price: 500, category: "manger", pic: "nems", description: "Nems croustillants.", available: false, orders: 6, waiting: 2 }),
  p({ vendorId: "v-ibrahima", name: "Impression noir et blanc", price: 25, unit: "/ page", category: "impression", pic: "impression", description: "A4, recto ou recto-verso. Envoie ton PDF sur WhatsApp.", available: true, orders: 44 }),
  p({ vendorId: "v-ibrahima", name: "Reliure spirale", price: 500, category: "impression", pic: "reliure", description: "Pour tes rapports de stage et de TP.", available: true, orders: 9 }),
  p({ vendorId: "v-fatou", name: "Tote bag en wax", price: 3500, oldPrice: 4500, category: "mode", pic: "tote", description: "Doublé, tient un ordinateur 15 pouces.", available: true, stock: 3, orders: 11 }),
  p({ vendorId: "v-fatou", name: "Bijoux en perles", price: 1500, category: "mode", pic: "bijoux", description: "Bracelets et boucles d'oreilles faits main.", available: true, orders: 7 }),
  p({ vendorId: "v-moussa", name: "Chargeur USB-C 30 W", price: 3500, category: "tech", pic: "chargeur", description: "Charge rapide, câble inclus.", available: true, orders: 14 }),
  p({ vendorId: "v-moussa", name: "Calculatrice Casio fx-991", price: 6000, oldPrice: 9000, category: "fournitures", pic: "casio", description: "Occasion, testée, piles neuves.", available: true, stock: 2, orders: 18 }),
  p({ vendorId: "v-moussa", name: "Écouteurs filaires", price: 2500, category: "tech", pic: "ecouteurs", description: "Prise jack, micro intégré.", available: true, orders: 5 }),
  p({ vendorId: "v-khady", name: "Cours de RDM", price: 2000, unit: "/ heure", category: "services", pic: "cours", description: "On reprend tes TD pas à pas.", available: true, orders: 10 }),
  p({ vendorId: "v-cheikh", name: "Café Touba", price: 100, unit: "/ gobelet", category: "boissons", pic: "cafe-touba", description: "Épicé au djar, servi chaud.", available: true, orders: 19, waiting: 9 }),
];

export const SEED_WISHES = [
  { id: "w-1", text: "Blouse de labo taille M", count: 4, createdAt: t0 + 8 * day },
  { id: "w-2", text: "Pastels", count: 3, createdAt: t0 + 9 * day },
  { id: "w-3", text: "Règle T pour le dessin", count: 2, createdAt: t0 + 10 * day },
];

/** Un produit est vraiment disponible si le produit ET la boutique le sont. */
export const isLive = (pr: Product, vd?: Vendor) => pr.available && (vd ? vd.selling : true);

export const formatPrice = (x: number) => `${x.toLocaleString("fr-FR").replace(/ | /g, " ")} FCFA`;

export const formatUntil = (u: string) => u.replace(":00", " h").replace(":", " h ");

export const discount = (pr: Product) =>
  pr.oldPrice && pr.oldPrice > pr.price ? Math.round((1 - pr.price / pr.oldPrice) * 100) : 0;

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

export function waLink(vd: Vendor, pr?: Product) {
  const text = pr
    ? `Salut ${vd.firstName}, je viens d'ESP Market. Je voudrais : ${pr.name} (${formatPrice(pr.price)}).`
    : `Salut ${vd.firstName}, je viens d'ESP Market.`;
  return `https://wa.me/${vd.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function slugify(s: string) {
  return normalize(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

export function initials(name: string) {
  return name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
