import type { CategoryId, FeedbackKind, Order, OrderStatus, Product, Vendor } from "./types";

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "manger", label: "Manger" },
  { id: "boissons", label: "Boissons" },
  { id: "mode", label: "Mode" },
  { id: "accessoires", label: "Accessoires" },
  { id: "chaussures", label: "Chaussures" },
  { id: "beaute", label: "Beauté" },
  { id: "parfums", label: "Parfums" },
  { id: "jeux", label: "Jeux et loisirs" },
  { id: "maison", label: "Maison" },
  { id: "tech", label: "Tech" },
  { id: "fournitures", label: "Fournitures" },
  { id: "services", label: "Services" },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const SHOP_COLORS = ["#ff6b1a", "#d63a2f", "#d6336c", "#f48fb1", "#7048e8", "#4c2a85", "#1c64f2", "#0f1a3c", "#0aa2c0", "#0f766e", "#2e8540", "#9ccc3c", "#ffc233", "#b7791f", "#7a4a2b", "#282828"];

/** Texte lisible sur la couleur choisie par le vendeur : blanc ou bleu nuit, le plus contrasté. */
export function inkOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#0f1a3c" : "#ffffff";
}

export const FEEDBACK: Record<FeedbackKind, { label: string; hint: string }> = {
  idee: { label: "Une idée", hint: "Ce serait bien si le site pouvait…" },
  souci: { label: "Un souci", hint: "Sur quelle page ? Qu'est-ce qui s'est passé ?" },
  bravo: { label: "Un bravo", hint: "Ce que tu aimes sur le site" },
};

/** On peut vraiment commander : produit, boutique et heure sont bons. */
export const isLive = (p: Product, v?: Vendor) => p.available && !p.hidden && !p.expired && !!v?.selling && v.status === "active";

export const formatPrice = (x: number) => `${x.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;
/** Un prix de départ (service au devis) s'annonce « Dès ». */
/** « / paquet », « 250 g »… Un vendeur y recopie parfois son prix (« 3000 fr/paquet de 15 ») : on ne l'affiche pas une deuxième fois. */
export const unitOf = (unit?: string | null) => {
  const u = (unit ?? "").trim().replace(/^\W*\d[\d\s.,]*(f\s?cfa|cfa|xof|francs?|frs?|f)(?![a-zà-ÿ])\s*/i, "");
  return /^[\d\s.,/]*$/.test(u) ? "" : u;
};

export const priceLabel = (p: { price: number; priceFrom?: boolean }) => (p.priceFrom ? "Dès " : "") + formatPrice(p.price);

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
/** Avec un prix de départ, le total n'est qu'un minimum tant que rien n'est accepté. */
export const isMinimum = (o: Pick<Order, "quote" | "status">) => !!o.quote && !["accepted", "ready", "done"].includes(o.status);
export const orderTotal = (o: Pick<Order, "quote" | "status" | "total">) => formatPrice(o.total) + (isMinimum(o) ? " minimum" : "");

export const orderMessage = (o: Order) =>
  [`Salut, je viens de commander sur ESP Market (n° ${o.code}) :`, ...o.items.map((i) => `- ${i.qty} × ${i.name}`), `Total : ${orderTotal(o)}`, o.delivery ? `À m'apporter : ${o.pickup}` : o.pickup && `Retrait : ${o.pickup}`, o.note]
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
export const buyerStatus = (o: Order) => (o.status === "sent" && o.proposed ? "Un prix à confirmer" : o.delivery && o.status === "ready" ? "Prête, on te l'apporte" : o.delivery && o.status === "done" ? "Reçue" : STATUS[o.status].buyer);
export const sellerStatus = (o: Order) => (o.status === "sent" && o.proposed ? "Attend le client" : o.delivery && o.status === "ready" ? "Prête, à apporter" : STATUS[o.status].seller);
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

/** Les six départements de l'ESP : tout le monde les écrit pareil. */
export const DEPARTMENTS = ["Génie civil", "Génie informatique", "Génie électrique", "Génie mécanique", "Génie chimique et biologie appliquée", "Gestion"];
export const STAFF = "Personnel de l'ESP";
export const CLASSES = ["DUT1", "DUT2", "L1", "L2", "L3", "DIT1", "DIT2", "DIC1", "DIC2", "DIC3", "DESCAF1", "DESCAF2", "M1", "M2", "Doctorat"];
/** Le DESCAF se fait en Gestion ; les autres classes existent dans plusieurs départements. */
export const classesOf = (dept: string) => (dept === STAFF ? [] : CLASSES.filter((c) => !c.startsWith("DESCAF") || !dept || dept === "Gestion"));
/** Une boutique garde un seul texte, « DIT1 Génie civil » : on le coupe pour le remplir, on le recolle pour l'enregistrer. */
export function splitPromo(promo: string): { cls: string; dept: string } {
  const dept = [...DEPARTMENTS, STAFF].find((d) => promo === d || promo.endsWith(` ${d}`)) ?? "";
  if (dept) return { cls: promo.slice(0, -dept.length).replace(/,? $/, ""), dept };
  // Écrit à la main avant la liste (« DIC1 Genie Civil », « Informatique ») : on reconnaît le département et la classe.
  const n = normalize(promo);
  const i = [/civil|btp/, /info|telecom|reseau/, /elec/, /meca/, /chimi|bio/, /gestion|compta|finance|management/].findIndex((r) => r.test(n));
  const cls = /\b(dut|dit|dic|descaf|licence|master|doctorat|[lm]) ?\d?\b/.exec(n)?.[0].replace(" ", "") ?? "";
  const known = CLASSES.find((c) => normalize(c) === cls) ?? cls.replace(/^./, (x) => x.toUpperCase());
  return i < 0 ? { cls: known || promo, dept: "" } : { cls: known, dept: DEPARTMENTS[i] };
}
export const joinPromo = (cls: string, dept: string) => (dept && cls ? `${cls.slice(0, 20)}${dept === STAFF ? "," : ""} ${dept}` : cls || dept);
