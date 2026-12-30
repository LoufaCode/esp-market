export type CategoryId = "manger" | "boissons" | "mode" | "accessoires" | "chaussures" | "beaute" | "parfums" | "jeux" | "maison" | "tech" | "fournitures" | "services";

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
  /** « J'apporte » : absent si tout se passe en rendez-vous. */
  delivery?: Delivery | null;
  /** Moyens de paiement acceptés, dans l'ordre. */
  pay?: Pay[];
  /** Interrupteur « je vends aujourd'hui ». */
  selling: boolean;
  /** Le produit phare choisi par le vendeur. */
  star?: string | null;
  status: "pending" | "active" | "suspended";
  followers: number;
  /** Note moyenne des commandes récupérées, null sans avis. */
  rating: number | null;
  ratings: number;
  /** Commandes récupérées depuis l'ouverture. */
  sales: number;
  createdAt: number;
  /** Délai de réponse habituel en minutes, null sans assez de réponses. */
  reply?: number | null;
};

export type Pay = "wave" | "om" | "especes";

export type Delivery = { places: string[]; when: string; fee: number; min: number };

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
  /** Tailles, goûts… L'acheteur en choisit une. */
  options?: string[];
  /** Service au devis : le prix est un point de départ. */
  priceFrom?: boolean;
  /** Adresse TikTok, YouTube ou Instagram. */
  video?: string | null;
  available: boolean;
  /** « 14:00 » : en vente chaque jour jusqu'à cette heure. */
  until: string | null;
  stock: number | null;
  hidden: boolean;
  /** Commandes des 7 derniers jours. */
  orders: number;
  /** Personnes qui attendent le retour du produit. */
  waiting: number;
  /** Personnes qui aiment ce produit. */
  likes?: number;
  createdAt: number;
  /** Calculé ici : l'heure limite du jour est passée. */
  expired?: boolean;
};

export type Wish = { id: string; text: string; count: number };
export type Catalog = { vendors: Vendor[]; products: Product[]; wishes: Wish[]; at: number };

export type OrderStatus = "sent" | "accepted" | "ready" | "done" | "declined" | "cancelled";
export type OrderItem = { productId: string | null; name: string; price: number; qty: number; image: string | null; priceFrom?: boolean; unit?: string | null };
export type Order = {
  id: string;
  code: string;
  status: OrderStatus;
  total: number;
  pickup: string;
  delivery?: boolean;
  /** Frais pour apporter, déjà compris dans le total. */
  fee?: number;
  note: string;
  reason: string | null;
  createdAt: number;
  vendorId: string;
  shopName: string;
  buyerName: string;
  /** Photo du client, donnée seulement au vendeur de la commande. */
  buyerPhoto?: string | null;
  /** Numéro de l'autre personne (vide si elle a supprimé son compte). */
  phone: string;
  rating: number | null;
  /** Au moins un prix de départ : le total est un minimum tant que le vendeur n'a pas donné son prix. */
  quote?: boolean;
  /** Prix final proposé par le vendeur, en attente de la réponse du client. */
  proposed?: number | null;
  proposedNote?: string | null;
  /** Le total de départ, si le client a accepté un autre prix. */
  firstTotal?: number | null;
  items: OrderItem[];
};

export type Notice = { id: number; kind: string; title: string; href: string; productId: string | null; read: boolean; createdAt: number };
export type Thread = {
  id: string;
  shopId: string;
  /** Je suis le vendeur dans cette discussion. */
  selling: boolean;
  stopped: boolean;
  name: string;
  /** Photo du client, vue par le vendeur. */
  photo?: string | null;
  lastAt: number | null;
  /** Dernier message lu par l'autre personne. */
  seen: number;
  unread: number;
  last: { body: string; photo: boolean; mine: boolean } | null;
};
export type Message = { id: number; mine: boolean; body: string; image: string | null; productId: string | null; at: number };
export type Conversation = Thread & { messages: Message[] };
export type ReportedThread = {
  id: string;
  why: string;
  bySeller: boolean;
  buyerId: string;
  buyer: string;
  buyerPhoto?: string | null;
  shopId: string;
  shopName: string;
  at: number;
  messages: { id: number; seller: boolean; body: string; image: string | null; at: number }[];
};
export type User = { id: string; name: string; phone: string | null; photo?: string | null; admin: boolean; blocked: boolean };
export type ShopChange = { shopName: string; whatsapp: string };
export type MyShop = Vendor & { whatsapp: string; fullName?: string | null; reason: string | null; change: ShopChange | null; views: number; revenue: number };

/** Ce que renvoie my_state() pour la personne connectée. */
export type Mine = {
  user: User;
  follows: string[];
  /** Produits aimés. */
  likes: string[];
  alerts: string[];
  notices: Notice[];
  orders: Order[];
  shop: MyShop | null;
  shopProducts: Product[];
  shopOrders: Order[];
};

export type Review = { id: string; author: string; rating: number; comment: string; reply: string | null; createdAt: number };
export type ShopReview = Review & { reported: boolean; hidden: boolean; code: string };

export type AdminAbuse = {
  /** `signs` : des indices de faux avis, pas des preuves. */
  reviews: (Review & { reported: boolean; hidden: boolean; userId: string | null; shopName: string; slug: string; signs: string[] })[];
  buyers: { id: string; userId: string; name: string; phone: string; details: string; shopName: string; code: string; times: number; createdAt: number }[];
  blocked: { id: string; name: string; phone: string | null }[];
};

export type FeedbackKind = "idee" | "souci" | "bravo";
export type Feedback = { id: number; kind: FeedbackKind; text: string; reply: string | null; open: boolean; createdAt: number };

export type ShopStats = { days: { day: string; views: number; orders: number; revenue: number }[]; top: { name: string; n: number }[]; again: number };

export type AdminStats = {
  days: { day: string; visits: number; users: number; orders: number; revenue: number }[];
  /** Sur 30 jours : clients servis, et ceux qui sont revenus commander. */
  buyers: number;
  again: number;
  delivered: number;
  statuses: Record<"done" | "open" | "declined" | "cancelled", number>;
  shops: { name: string; n: number; revenue: number }[];
  products: { name: string; n: number }[];
  categories: { name: CategoryId; n: number }[];
  feedback: (Feedback & { author: string; shop: string | null })[];
};

/** admin_accounts() : tous les comptes du site. */
export type AdminAccount = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  admin: boolean;
  blocked: boolean;
  createdAt: number;
  seenAt: number | null;
  orders: number;
  done: number;
  shop: { name: string; slug: string; status: "active" | "pending" | "suspended" } | null;
};

/** admin_pulse() : l'identité des vendeurs et de quoi agir. Absent tant que la migration 0009 n'est pas passée. */
export type AdminPulse = {
  owners: Record<string, { userId: string; name: string; declared: boolean; email: string | null; since: number }>;
  waiting: { id: string; code: string; shopId: string; total: number; createdAt: number }[];
  funnel: Record<"visits" | "looked" | "ordered" | "done", number>;
  hours: number[];
  looks: { id: string; name: string; shop: string; views: number; orders: number }[];
  twins: { phone: string; names: string[] }[];
  photos: { n: number; bytes: number };
  database: number;
};

export type AdminState = {
  stats: Record<"visitors" | "previous" | "returning" | "buyers" | "orders" | "done" | "lost" | "revenue" | "users", number>;
  shops: (Vendor & { whatsapp: string; reason: string | null; products: number; change: ShopChange | null })[];
  reports: { id: string; reason: string; details: string; shopId: string; productId: string | null; productName: string | null; shopName: string; createdAt: number }[];
  hidden: { id: string; name: string; reason: string | null; shopName: string }[];
  log: { id: number; action: string; target: string; detail: string; createdAt: number }[];
};
