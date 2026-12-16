"use server";

import { revalidatePath } from "next/cache";
import { catalogChanged } from "./cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer, UUID } from "@/lib/data";
import { anonymousFingerprint } from "@/lib/server/fingerprint";
import { fieldErrors, reportSchema } from "@/lib/validation";
import { friendly, type ActionResult } from "./result";

type Login = { ok: false; error: string; login: true };
const needLogin: Login = { ok: false, error: "Connecte-toi pour ça (un code par e-mail, sans mot de passe).", login: true };

export async function toggleFollow(vendorId: string, on: boolean): Promise<ActionResult | Login> {
  const viewer = await getViewer();
  if (!viewer) return needLogin;
  if (!UUID.test(vendorId)) return { ok: false, error: "Boutique introuvable." };
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("follows").upsert({ user_id: viewer.id, vendor_id: vendorId }, { onConflict: "user_id,vendor_id", ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("user_id", viewer.id).eq("vendor_id", vendorId);
  if (error) return { ok: false, error: friendly(error) };
  catalogChanged();
  return { ok: true };
}

export async function toggleAlert(productId: string, on: boolean): Promise<ActionResult | Login> {
  const viewer = await getViewer();
  if (!viewer) return needLogin;
  if (!UUID.test(productId)) return { ok: false, error: "Produit introuvable." };
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("alerts").upsert({ user_id: viewer.id, product_id: productId }, { onConflict: "user_id,product_id", ignoreDuplicates: true })
    : await supabase.from("alerts").delete().eq("user_id", viewer.id).eq("product_id", productId);
  if (error) return { ok: false, error: friendly(error) };
  catalogChanged();
  return { ok: true, message: on ? "On te prévient ici dès que c'est de nouveau disponible, sur tous tes appareils." : "Alerte retirée." };
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return needLogin;
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", viewer.id).is("read_at", null);
  catalogChanged();
  return { ok: true };
}

/** « Je cherche… » : sans compte, limité à 5 demandes par jour et par personne. */
export async function addWish(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const text = String(form.get("text") ?? "").trim();
  if (text.length < 2 || text.length > 80) return { ok: false, error: "Entre 2 et 80 caractères.", fields: { text: "Entre 2 et 80 caractères" } };
  const voter = await anonymousFingerprint(true);
  const { data, error } = await createAdminClient().rpc("add_wish", { p_text: text, p_voter: voter });
  if (error) return { ok: false, error: friendly(error) };
  if (data === "limited") return { ok: false, error: "Tu as déjà envoyé 5 demandes aujourd'hui. Reviens demain." };
  if (data === "invalid") return { ok: false, error: "Entre 2 et 80 caractères." };
  revalidatePath("/vendeur");
  return { ok: true, message: "C'est noté. Les vendeurs du campus le verront." };
}

export async function createReport(input: { productId: string | null; vendorId: string | null; reason: string; details: string }): Promise<ActionResult | Login> {
  const viewer = await getViewer();
  if (!viewer) return needLogin;
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Vérifie le formulaire.", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    reporter_id: viewer.id,
    product_id: parsed.data.productId,
    vendor_id: parsed.data.productId ? null : parsed.data.vendorId,
    reason: parsed.data.reason,
    details: parsed.data.details,
  });
  if (error?.code === "23505") return { ok: true, message: "Tu as déjà signalé cette annonce : l'équipe va regarder." };
  if (error) return { ok: false, error: friendly(error) };
  return { ok: true, message: "Merci. L'équipe de modération va regarder rapidement." };
}
