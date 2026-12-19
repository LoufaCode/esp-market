export type CategoryId = "manger" | "boissons" | "mode" | "chaussures" | "beaute" | "maison" | "tech" | "impression" | "fournitures" | "services";

export type Vendor = {
  id: string;
  slug: string;
  shopName: string;
  firstName: string;
  /** Promo / filière (ex. « DIT1 Génie civil »). */
  promo: string;
  bio: string;
  color: string;
  /** Chemins dans le stockage, choisis par le vendeur. */
  logo: string | null;
  cover: string | null;
  /** Interrupteur « je vends aujourd'hui ». */
  selling: boolean;
  status: "pending" | "active" | "suspended";
  followers: number;
  /** Note moyenne des commandes récupérées, null sans avis. */
  rating: number | null;
  ratings: number;
  /** Commandes récupérées depuis l'ouverture. */
  sales: number;
  createdAt: number;
};

export type Product = {
  id: string;
  vendorId: string;
  name: string;
  price: number;
  /** Prix barré : seulement pour une vraie promo. */
  oldPrice: number | null;
  /** Ce que le prix couvre (« / page », « / heure »…). */
  unit: string | null;
  category: CategoryId;
  /** Chemins dans le stockage, ou adresses complètes. La première est la photo principale. */
  images: string[];
  description: string;
  available: boolean;
  /** « 14:00 » : en vente chaque jour jusqu'à cette heure. */
  until: string | null;
  stock: number | null;
  hidden: boolean;
  /** Commandes des 7 derniers jours. */
  orders: number;
  /** Personnes qui attendent le retour du produit. */
  waiting: number;
  createdAt: number;
  /** Calculé ici : l'heure limite du jour est passée. */
  expired?: boolean;
};

export type Wish = { id: string; text: string; count: number };
export type Catalog = { vendors: Vendor[]; products: Product[]; wishes: Wish[]; at: number };

export type OrderStatus = "sent" | "accepted" | "ready" | "done" | "declined" | "cancelled";
export type OrderItem = { productId: string | null; name: string; price: number; qty: number; image: string | null };
export type Order = {
  id: string;
  code: string;
  status: OrderStatus;
  total: number;
  pickup: string;
  note: string;
  reason: string | null;
  createdAt: number;
  vendorId: string;
  shopName: string;
  buyerName: string;
  /** Numéro de l'autre personne (vide si elle a supprimé son compte). */
  phone: string;
  rating: number | null;
  items: OrderItem[];
};

export type Notice = { id: number; kind: string; title: string; href: string; productId: string | null; read: boolean; createdAt: number };
export type User = { id: string; name: string; phone: string | null; admin: boolean; blocked: boolean };
export type ShopChange = { shopName: string; whatsapp: string };
export type MyShop = Vendor & { whatsapp: string; reason: string | null; change: ShopChange | null; views: number; revenue: number };

/** Ce que renvoie my_state() pour la personne connectée. */
export type Mine = {
  user: User;
  follows: string[];
  alerts: string[];
  notices: Notice[];
  orders: Order[];
  shop: MyShop | null;
  shopProducts: Product[];
  shopOrders: Order[];
};

export type Review = { id: string; author: string; rating: number; comment: string; createdAt: number };

export type AdminState = {
  stats: Record<"visitors" | "previous" | "returning" | "buyers" | "orders" | "done" | "lost" | "revenue" | "users", number>;
  shops: (Vendor & { whatsapp: string; reason: string | null; products: number; change: ShopChange | null })[];
  reports: { id: string; reason: string; details: string; shopId: string; productId: string | null; productName: string | null; shopName: string; createdAt: number }[];
  hidden: { id: string; name: string; reason: string | null; shopName: string }[];
  log: { id: number; action: string; target: string; detail: string; createdAt: number }[];
};
