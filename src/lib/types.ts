export type CategoryId =
  | "manger"
  | "boissons"
  | "impression"
  | "fournitures"
  | "mode"
  | "tech"
  | "services";

export type Vendor = {
  id: string;
  slug: string;
  shopName: string;
  firstName: string;
  /** Promo / filière (ex. « DIT1 Génie civil »). */
  promo: string;
  bio: string;
  /** Numéro WhatsApp au format international sans « + » (ex. 221771234567). */
  whatsapp: string;
  /** Couleur du logo de la boutique. */
  color: string;
  /** Pause générale : le vendeur ne vend pas aujourd'hui. */
  selling: boolean;
  /** Abonnés venus d'autres appareils (démo). */
  baseFollowers: number;
  createdAt: number;
};

export type Product = {
  id: string;
  vendorId: string;
  name: string;
  price: number;
  /** Prix barré : seulement pour une vraie promo. */
  oldPrice?: number;
  /** Ce que le prix couvre (« la page », « l'heure »…). */
  unit?: string;
  category: CategoryId;
  /** Photo : adresse web ou photo envoyée par le vendeur (data URL). */
  image?: string;
  /** Autres photos du produit. */
  gallery?: string[];
  description: string;
  available: boolean;
  /** « 14:00 » : dispo jusqu'à cette heure aujourd'hui. */
  until?: string;
  /** Quantité restante, seulement si le vendeur la donne. */
  stock?: number;
  /** Clics sur « Commander » ces 7 derniers jours. */
  orders: number;
  views: number;
  /** Personnes qui attendent le retour du produit. */
  waiting: number;
  createdAt: number;
};

export type Wish = {
  id: string;
  text: string;
  count: number;
  createdAt: number;
};

export type State = {
  vendors: Vendor[];
  products: Product[];
  follows: string[];
  alerts: string[];
  inbox: string[];
  wishes: Wish[];
  me: string | null;
};
