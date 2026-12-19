/** Boutiques d'essai de la base locale (développement seulement, jamais en ligne). */
import type { PhotoId } from "../photos";
import type { CategoryId } from "../types";

type SeedProduct = {
  shop: string; name: string; price: number; oldPrice?: number; unit?: string; category: CategoryId;
  pic: PhotoId; description: string; available: boolean; until?: string; stock?: number; orders: number;
};

export const SHOPS = [
  { id: "aissatou", slug: "madd-and-co", shopName: "Madd & Co", firstName: "Aïssatou", promo: "DIC1 Informatique", bio: "Madd et jus frais, tous les midis.", whatsapp: "221770000001", color: "#ff6b1a" },
  { id: "mame", slug: "chez-mame", shopName: "Chez Mame", firstName: "Mame Diarra", promo: "DUT2 Gestion", bio: "Fataya, nems et thiakry faits le matin.", whatsapp: "221770000002", color: "#d6336c" },
  { id: "ibrahima", slug: "print-express", shopName: "Print Express", firstName: "Ibrahima", promo: "DIT1 Génie civil", bio: "Impression, reliure et scan.", whatsapp: "221770000003", color: "#1c64f2" },
  { id: "fatou", slug: "fatou-style", shopName: "Fatou Style", firstName: "Fatou", promo: "DIC2 Télécoms", bio: "Sacs en wax et bijoux faits main.", whatsapp: "221770000004", color: "#7048e8" },
  { id: "moussa", slug: "tech-campus", shopName: "Tech Campus", firstName: "Moussa", promo: "L3 Réseaux", bio: "Chargeurs, écouteurs, calculatrices.", whatsapp: "221770000005", color: "#2e8540" },
  { id: "khady", slug: "khady-cours", shopName: "Khady Cours", firstName: "Khady", promo: "DIC3 Génie civil", bio: "Cours de RDM et de maths.", whatsapp: "221770000006", color: "#b7791f" },
  { id: "cheikh", slug: "cafe-touba-cheikh", shopName: "Café Touba Cheikh", firstName: "Cheikh", promo: "DIT2 Électromécanique", bio: "Café Touba chaud, le matin.", whatsapp: "221770000007", color: "#282828", selling: false },
];

export const PRODUCTS: SeedProduct[] = [
  { shop: "aissatou", name: "Madd sucre-sel-piment", price: 200, category: "manger", pic: "madd", description: "Un madd entier, assaisonné comme tu veux.", available: true, until: "14:00", orders: 23 },
  { shop: "aissatou", name: "Jus de madd 33 cl", price: 300, category: "boissons", pic: "jus-madd", description: "Jus de madd maison, bien frais.", available: true, until: "14:00", stock: 6, orders: 31 },
  { shop: "aissatou", name: "Jus de bissap 33 cl", price: 250, category: "boissons", pic: "bissap", description: "Bissap rouge à la menthe.", available: true, orders: 12 },
  { shop: "aissatou", name: "Jus de bouye 33 cl", price: 300, category: "boissons", pic: "bouye", description: "Pain de singe onctueux.", available: false, orders: 8 },
  { shop: "mame", name: "Fataya viande (x3)", price: 300, category: "manger", pic: "fataya", description: "Trois fataya avec la sauce.", available: true, until: "12:30", orders: 27 },
  { shop: "mame", name: "Beignets et fataya", price: 500, category: "manger", pic: "beignets", description: "Assiette de beignets et de petits fataya.", available: true, orders: 16 },
  { shop: "mame", name: "Thiakry 25 cl", price: 300, category: "manger", pic: "thiakry", description: "Thiakry crémeux.", available: true, stock: 4, orders: 15 },
  { shop: "mame", name: "Nems (x4)", price: 500, category: "manger", pic: "nems", description: "Nems croustillants.", available: false, orders: 6 },
  { shop: "ibrahima", name: "Impression noir et blanc", price: 25, unit: "/ page", category: "impression", pic: "impression", description: "A4, recto ou recto-verso. Envoie ton PDF sur WhatsApp.", available: true, orders: 44 },
  { shop: "ibrahima", name: "Reliure spirale", price: 500, category: "impression", pic: "reliure", description: "Pour tes rapports de stage et de TP.", available: true, orders: 9 },
  { shop: "fatou", name: "Tote bag en wax", price: 3500, oldPrice: 4500, category: "mode", pic: "tote", description: "Doublé, tient un ordinateur 15 pouces.", available: true, stock: 3, orders: 11 },
  { shop: "fatou", name: "Bijoux en perles", price: 1500, category: "mode", pic: "bijoux", description: "Bracelets et boucles d'oreilles faits main.", available: true, orders: 7 },
  { shop: "moussa", name: "Chargeur USB-C 30 W", price: 3500, category: "tech", pic: "chargeur", description: "Charge rapide, câble inclus.", available: true, orders: 14 },
  { shop: "moussa", name: "Calculatrice Casio fx-991", price: 6000, oldPrice: 9000, category: "fournitures", pic: "casio", description: "Occasion, testée, piles neuves.", available: true, stock: 2, orders: 18 },
  { shop: "moussa", name: "Écouteurs filaires", price: 2500, category: "tech", pic: "ecouteurs", description: "Prise jack, micro intégré.", available: true, orders: 5 },
  { shop: "khady", name: "Cours de RDM", price: 2000, unit: "/ heure", category: "services", pic: "cours", description: "On reprend tes TD pas à pas.", available: true, orders: 10 },
  { shop: "fatou", name: "Hijab en soie de Médine", price: 2500, category: "mode", pic: "hijab", description: "Plusieurs couleurs.", available: true, orders: 4 },
  { shop: "fatou", name: "Baskets rouges", price: 12000, oldPrice: 15000, category: "chaussures", pic: "baskets", description: "Du 38 au 44.", available: true, orders: 3 },
  { shop: "fatou", name: "Parfum 50 ml", price: 5000, category: "beaute", pic: "parfum", description: "Boisé ou sucré.", available: true, orders: 6 },
  { shop: "moussa", name: "Lampe de chevet", price: 4000, category: "maison", pic: "lampe", description: "Ampoule incluse.", available: true, stock: 5, orders: 2 },
  { shop: "cheikh", name: "Café Touba", price: 100, unit: "/ gobelet", category: "boissons", pic: "cafe-touba", description: "Épicé au djar, servi chaud.", available: true, orders: 19 },
];

export const WISHES = ["Blouse de labo taille M", "Pastels", "Règle T pour le dessin"];
