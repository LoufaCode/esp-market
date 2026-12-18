/**
 * Qui répond du site. Réglé dans Vercel (et .env.local), pas dans le code : le dépôt est public.
 * La loi sénégalaise demande un contact visible pour les réclamations (décret 2008-718, article 8).
 */
export const EDITOR = {
  name: process.env.NEXT_PUBLIC_EDITOR_NAME?.trim() ?? "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ?? "",
};
export const UPDATED = "18 décembre 2026";
