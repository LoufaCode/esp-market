import { z } from "zod";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { SHOP_COLORS } from "./catalog";

/**
 * Numéro WhatsApp → format international sans « + ». Un numéro sans indicatif est lu comme sénégalais.
 * Renvoie null si le numéro n'est pas valide (mobile ou fixe).
 */
export function normalizeWhatsApp(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, "");
  const withPlus = digits.startsWith("+") ? digits : digits.startsWith("00") ? `+${digits.slice(2)}` : digits;
  const parsed = withPlus.startsWith("+")
    ? parsePhoneNumberFromString(withPlus)
    : parsePhoneNumberFromString(withPlus.startsWith("221") && withPlus.length === 12 ? `+${withPlus}` : withPlus, "SN");
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number.replace("+", "");
}

/** Pour l'édition : on montre le numéro national (77 123 45 67) si c'est un numéro sénégalais. */
export function displayWhatsApp(e164: string): string {
  const parsed = parsePhoneNumberFromString(`+${e164}`);
  if (!parsed) return e164;
  return parsed.country === "SN" ? parsed.formatNational() : parsed.formatInternational();
}

const text = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, min <= 1 ? `${label} : obligatoire` : `${label} : au moins ${min} caractères`)
    .max(max, `${label} : ${max} caractères maximum`);

export const shopSchema = z.object({
  shopName: text(2, 60, "Nom de la boutique"),
  firstName: text(1, 40, "Prénom"),
  promo: z.string().trim().max(60, "Promo : 60 caractères maximum"),
  bio: z.string().trim().max(200, "Description : 200 caractères maximum"),
  whatsapp: z
    .string()
    .transform((v, ctx) => {
      const n = normalizeWhatsApp(v);
      if (!n) {
        ctx.addIssue({ code: "custom", message: "Numéro WhatsApp invalide (ex. 77 123 45 67)" });
        return z.NEVER;
      }
      return n;
    }),
  color: z.string().refine((c) => SHOP_COLORS.includes(c), "Couleur inconnue"),
});
export type ShopInput = z.infer<typeof shopSchema>;

export const PRICE_MIN = 5;
export const PRICE_MAX = 1_000_000;
/** Au-delà, on demande une confirmation (faute de frappe probable sur le campus). */
export const PRICE_CONFIRM = 100_000;

const money = (label: string) =>
  z.coerce
    .number({ message: `${label} : nombre attendu` })
    .int(`${label} : sans centimes`)
    .min(PRICE_MIN, `${label} : au moins ${PRICE_MIN} FCFA`)
    .max(PRICE_MAX, `${label} : ${PRICE_MAX.toLocaleString("fr-FR")} FCFA maximum`);

const storagePath = z
  .string()
  .regex(/^(\/demo\/[a-z0-9-]+\.(webp|jpg)|[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg|png))$/, "Photo invalide");

export const productSchema = z
  .object({
    name: text(2, 80, "Nom"),
    price: money("Prix"),
    oldPrice: z.union([z.literal("").transform(() => null), money("Ancien prix")]).nullable(),
    unit: z.string().trim().max(20, "Unité : 20 caractères maximum"),
    category: z.enum(["manger", "boissons", "impression", "fournitures", "mode", "tech", "services"], {
      message: "Choisis une catégorie",
    }),
    imagePath: z.union([z.literal("").transform(() => null), storagePath]).nullable(),
    gallery: z.array(storagePath).max(4),
    description: z.string().trim().max(1000, "Description : 1000 caractères maximum"),
    available: z.boolean(),
    until: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/, "Heure invalide")]),
    stock: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(0).max(9999, "Quantité : 9999 maximum")]).nullable(),
    priceConfirmed: z.boolean().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.oldPrice !== null && d.oldPrice <= d.price) {
      ctx.addIssue({ code: "custom", path: ["oldPrice"], message: "L'ancien prix doit être plus élevé que le prix" });
    }
    if (d.price >= PRICE_CONFIRM && !d.priceConfirmed) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Prix élevé : confirme qu'il n'y a pas de faute de frappe" });
    }
  });
export type ProductInput = z.infer<typeof productSchema>;

export const REPORT_REASONS = {
  arnaque: "Arnaque ou annonce trompeuse",
  interdit: "Produit interdit ou dangereux",
  faux_profil: "Faux profil ou usurpation",
  harcelement: "Harcèlement ou propos déplacés",
  prix_trompeur: "Prix ou promo trompeurs",
  autre: "Autre",
} as const;

export const reportSchema = z
  .object({
    productId: z.uuid().nullable(),
    vendorId: z.uuid().nullable(),
    reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS, ...(keyof typeof REPORT_REASONS)[]], {
      message: "Choisis un motif",
    }),
    details: z.string().trim().max(500, "500 caractères maximum"),
  })
  .refine((d) => d.productId || d.vendorId, "Cible manquante");

export const emailSchema = z.email("Adresse e-mail invalide").trim().toLowerCase().max(200);
export const codeSchema = z.string().trim().regex(/^\d{6}$/, "Le code a 6 chiffres");

/** Erreurs Zod → { champ: message } pour les afficher sous chaque champ. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    out[k] ??= issue.message;
  }
  return out;
}
