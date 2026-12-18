import { PHOTOS, type PhotoId } from "./photos";
import type { CategoryId, Order, OrderStatus, Product, Vendor } from "./types";

export const CATEGORIES: { id: CategoryId; label: string; photo: PhotoId }[] = [
  { id: "manger", label: "Manger", photo: "fataya" },
  { id: "boissons", label: "Boissons", photo: "bissap" },
  { id: "impression", label: "Impression", photo: "impression" },
  { id: "fournitures", label: "Fournitures", photo: "casio" },
  { id: "mode", label: "Mode", photo: "tote" },
  { id: "tech", label: "Tech", photo: "chargeur" },
  { id: "services", label: "Cours", photo: "cours" },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
export const photo = (id: PhotoId) => PHOTOS[id].src;

export const SHOP_COLORS = ["#ff6b1a", "#d6336c", "#1c64f2", "#2e8540", "#7048e8", "#b7791f", "#282828"];

/** On peut vraiment commander : produit, boutique et heure sont bons. */
export const isLive = (p: Product, v?: Vendor) => p.available && !p.hidden && !p.expired && !!v?.selling && v.status === "active";

export const formatPrice = (x: number) => `${x.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;

export const formatUntil = (u: string) => u.replace(":00", " h").replace(":", " h ");

/** « 45 min », « 2 h 10 » avant l'heure limite du jour. */
export function timeLeft(until: string, at: number) {
  const [h, m] = until.split(":").map(Number);
  const now = new Date(at);
  const min = h * 60 + m - (now.getUTCHours() * 60 + now.getUTCMinutes());
  if (min <= 0) return null;
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`;
}

export const discount = (p: Product) => (p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

export const wa = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

/** « 221771234567 » → « 77 123 45 67 ». */
export const formatPhone = (p: string) => p.replace(/^221(\d{2})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");

export const orderLines = (o: Order) => o.items.map((i) => `${i.qty} × ${i.name}`).join(", ");

/** Message de l'acheteur au vendeur. */
export const orderMessage = (o: Order) =>
  [`Salut, je viens de commander sur ESP Market (n° ${o.code}) :`, ...o.items.map((i) => `- ${i.qty} × ${i.name}`), `Total : ${formatPrice(o.total)}`, o.pickup && `Retrait : ${o.pickup}`, o.note]
    .filter(Boolean)
    .join("\n");

export const STATUS: Record<OrderStatus, { buyer: string; seller: string }> = {
  sent: { buyer: "En attente du vendeur", seller: "À accepter" },
  accepted: { buyer: "Acceptée, en préparation", seller: "À préparer" },
  ready: { buyer: "Prête, va la récupérer", seller: "Prête, à remettre" },
  done: { buyer: "Récupérée", seller: "Remise" },
  declined: { buyer: "Refusée", seller: "Refusée" },
  cancelled: { buyer: "Annulée", seller: "Annulée par le client" },
};
export const isOpen = (o: Order) => o.status === "sent" || o.status === "accepted" || o.status === "ready";

export function ago(t: number, at: number) {
  const min = Math.max(0, Math.round((at - t) / 60000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  if (min < 24 * 60) return `il y a ${Math.round(min / 60)} h`;
  const d = Math.round(min / 1440);
  return d === 1 ? "hier" : `il y a ${d} jours`;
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
