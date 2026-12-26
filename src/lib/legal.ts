/**
 * Qui répond du site. Réglé dans Vercel (et .env.local), pas dans le code : le dépôt est public.
 * La loi sénégalaise demande un contact visible pour les réclamations (décret 2008-718, article 8).
 */
export const EDITOR = {
  name: process.env.NEXT_PUBLIC_EDITOR_NAME?.trim() ?? "",
  email: process.env.CONTACT_EMAIL?.trim() ?? "", // sans réglage à part : l'adresse qui envoie les mails (next.config.ts)
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ?? "",
};
/** Ouvre WhatsApp sur le numéro de l'équipe, avec le début du message. */
export const teamChat = (text: string) => `https://wa.me/${EDITOR.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
export const UPDATED = "26 décembre 2026";
