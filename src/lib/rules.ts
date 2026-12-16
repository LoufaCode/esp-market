/* Règles partagées entre le navigateur et le serveur, sans dépendance (Zod reste côté serveur). */

export const PRICE_MIN = 5;
export const PRICE_MAX = 1_000_000;
/** Au-delà, on demande une confirmation (faute de frappe probable sur le campus). */
export const PRICE_CONFIRM = 100_000;

export const REPORT_REASONS = {
  arnaque: "Arnaque ou annonce trompeuse",
  interdit: "Produit interdit ou dangereux",
  faux_profil: "Faux profil ou usurpation",
  harcelement: "Harcèlement ou propos déplacés",
  prix_trompeur: "Prix ou promo trompeurs",
  autre: "Autre",
} as const;

