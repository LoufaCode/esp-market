"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/data";
import { slugify } from "@/lib/catalog";
import { fieldErrors, shopSchema } from "@/lib/validation";
import { friendly, type ActionResult } from "./result";

function shopInput(form: FormData) {
  return shopSchema.safeParse({
    shopName: form.get("shopName") ?? "",
    firstName: form.get("firstName") ?? "",
    promo: form.get("promo") ?? "",
    bio: form.get("bio") ?? "",
    whatsapp: form.get("whatsapp") ?? "",
    color: form.get("color") ?? "",
  });
}

const toRow = (d: ReturnType<typeof shopSchema.parse>) => ({
  shop_name: d.shopName,
  first_name: d.firstName,
  promo: d.promo,
  bio: d.bio,
  whatsapp: d.whatsapp,
  color: d.color,
});

export async function createShop(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  if (viewer.status !== "active") return { ok: false, error: "Ton compte est suspendu." };
  const parsed = shopInput(form);
  const fields = parsed.success ? {} : fieldErrors(parsed.error);
  if (form.get("consent") !== "on") fields.consent = "Accepte les conditions pour ouvrir ta boutique";
  if (!parsed.success || fields.consent) return { ok: false, error: "Vérifie les champs en rouge.", fields };
  const supabase = await createClient();
  const base = slugify(parsed.data.shopName) || "boutique";
  // Identifiant d'adresse unique : la contrainte UNIQUE de la base tranche en cas de collision.
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    const { error } = await supabase.from("vendors").insert({ ...toRow(parsed.data), slug, consent_at: new Date().toISOString() });
    if (!error) {
      revalidatePath("/", "layout");
      return { ok: true, message: "Ta boutique est créée." };
    }
    if (error.code === "23505" && /owner_id/.test(error.message)) return { ok: false, error: "Tu as déjà une boutique." };
    if (error.code !== "23505") return { ok: false, error: friendly(error) };
  }
  return { ok: false, error: "Ce nom est déjà pris, essaie une variante." };
}

export async function updateShop(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  const parsed = shopInput(form);
  if (!parsed.success) return { ok: false, error: "Vérifie les champs en rouge.", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").update(toRow(parsed.data)).eq("owner_id", viewer.id).select("id");
  if (error) return { ok: false, error: friendly(error) };
  if (!data.length) return { ok: false, error: "Boutique introuvable ou suspendue." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Modifications enregistrées." };
}

export async function setSelling(on: boolean): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").update({ selling: on }).eq("owner_id", viewer.id).select("id");
  if (error || !data.length) return { ok: false, error: friendly(error, "Boutique introuvable ou suspendue.") };
  revalidatePath("/", "layout");
  return { ok: true, message: on ? "Boutique ouverte : tes clients en attente sont prévenus." : "Boutique en pause." };
}

export async function requestVerification(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  const note = String(form.get("note") ?? "").trim();
  if (note.length < 3) return { ok: false, error: "Précise ta promo et ta filière.", fields: { note: "Précise ta promo et ta filière" } };
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_verification", { p_note: note.slice(0, 300) });
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/vendeur");
  return { ok: true, message: "Demande envoyée. Un membre de l'équipe te valide au plus vite." };
}

/** Fermer la boutique : masquée tout de suite, données supprimées après 30 jours. */
export async function closeShop(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "FERMER") {
    return { ok: false, error: "Écris FERMER pour confirmer.", fields: { confirm: "Écris FERMER pour confirmer" } };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_my_shop");
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/", "layout");
  redirect("/vendeur?fermee=1");
}

/** Supprimer son compte : profil, boutique, produits, photos, suivis et alertes. */
export async function deleteAccount(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "SUPPRIMER") {
    return { ok: false, error: "Écris SUPPRIMER pour confirmer.", fields: { confirm: "Écris SUPPRIMER pour confirmer" } };
  }
  const admin = createAdminClient();
  const { data: files } = await admin.storage.from("products").list(viewer.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("products").remove(files.map((f) => `${viewer.id}/${f.name}`));
  const { error } = await admin.auth.admin.deleteUser(viewer.id);
  if (error) return { ok: false, error: "La suppression a échoué. Réessaie ou contacte l'équipe." };
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?compte-supprime=1");
}
