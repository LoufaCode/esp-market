export type CategoryId = "manger" | "boissons" | "impression" | "fournitures" | "mode" | "tech" | "services";

export type ShopStatus = "pending" | "approved" | "suspended" | "closed";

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
  color: string;
  /** Logo dessiné (boutiques de démonstration seulement). */
  logo: string | null;
  /** « Je vends aujourd'hui » : pause générale de la boutique. */
  selling: boolean;
  status: ShopStatus;
  isDemo: boolean;
  /** Abonnés réels (comptés par la base). */
  followers: number;
};

export type Product = {
  id: string;
  vendorId: string;
  name: string;
  price: number;
  /** Prix barré : seulement pour une vraie promo. */
  oldPrice: number | null;
  /** Ce que le prix couvre (« / page », « / heure »…). */
  unit: string;
  category: CategoryId;
  /** Chemin enregistré en base (stockage ou /demo/…). */
  imagePath: string | null;
  gallery: string[];
  description: string;
  available: boolean;
  /** Fin de disponibilité (ISO), null = sans limite. */
  until: string | null;
  stock: number | null;
  /** Stock mis à jour il y a moins de 24 h (sinon on n'affiche pas « plus que N »). */
  stockFresh: boolean;
  hidden: boolean;
  isDemo: boolean;
  /** Visiteurs distincts par jour (dédupliqués côté serveur). */
  views: number;
  /** Clics distincts sur « Contacter sur WhatsApp » : ce n'est pas une vente confirmée. */
  contacts: number;
  /** Personnes qui attendent le retour du produit. */
  waiting: number;
  createdAt: string;
};

export type Wish = { id: string; text: string; count: number };

export type Viewer = {
  id: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  espVerified: boolean;
  verificationRequested: boolean;
  suspendedReason: string | null;
};

export type Notification = {
  id: number;
  productId: string | null;
  kind: string;
  message: string;
  createdAt: string;
  read: boolean;
};
