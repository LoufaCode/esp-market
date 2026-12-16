"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer, UUID } from "@/lib/data";
import { untilFromTime } from "@/lib/time";
import { fieldErrors, productSchema } from "@/lib/validation";
import { friendly, type ActionResult } from "./result";

export type ProductDraft = {
  id?: string;
  name: string;
  price: string;
  oldPrice: string;
  unit: string;
  category: string;
  imagePath: string;
  gallery: string[];
  description: string;
  available: boolean;
  until: string;
  stock: string;
  priceConfirmed?: boolean;
};

const ownFile = (uid: string) => (p: string | null) => Boolean(p && p.startsWith(`${uid}/`));

export async function saveProduct(draft: ProductDraft): Promise<ActionResult<{ id: string }>> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Connecte-toi d'abord." };
  const parsed = productSchema.safeParse(draft);
  if (!parsed.success) return { ok: false, error: "Vérifie les champs en rouge.", fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const until = d.available && d.until ? untilFromTime(d.until) : null;
  if (d.available && d.until && !until) {
    return { ok: false, error: "Cette heure est déjà passée aujourd'hui.", fields: { until: "Heure déjà passée : laisse vide ou choisis plus tard" } };
  }
  const supabase = await createClient();
  const { data: shop } = await supabase.from("vendors").select("id").eq("owner_id", viewer.id).in("status", ["pending", "approved"]).maybeSingle();
  if (!shop) return { ok: false, error: "Ouvre d'abord ta boutique (ou elle est suspendue)." };
  const row = {
    name: d.name,
    price: d.price,
    old_price: d.oldPrice,
    unit: d.unit,
    category: d.category,
    image_path: d.imagePath,
    gallery: d.gallery,
    description: d.description,
    available: d.available,
    available_until: until,
    stock: d.stock,
  };

  if (draft.id) {
    if (!UUID.test(draft.id)) return { ok: false, error: "Produit introuvable." };
    const { data: before } = await supabase.from("products").select("image_path, gallery").eq("id", draft.id).eq("vendor_id", shop.id).maybeSingle();
    if (!before) return { ok: false, error: "Ce produit n'est pas dans ta boutique." };
    const { error } = await supabase.from("products").update(row).eq("id", draft.id).eq("vendor_id", shop.id);
    if (error) return { ok: false, error: friendly(error) };
    // Photos remplacées : on libère le stockage.
    const kept = new Set([d.imagePath, ...d.gallery]);
    const removed = [before.image_path as string | null, ...((before.gallery as string[]) ?? [])].filter(ownFile(viewer.id)).filter((p) => !kept.has(p));
    if (removed.length) await supabase.storage.from("products").remove(removed as string[]);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: draft.id }, message: "Produit enregistré." };
  }

  const { data, error } = await supabase.from("products").insert({ ...row, vendor_id: shop.id }).select("id").single();
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/", "layout");
  return { ok: true, data: { id: data.id }, message: "Produit en vente." };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer || !UUID.test(id)) return { ok: false, error: "Produit introuvable." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").delete().eq("id", id).select("image_path, gallery");
  if (error) return { ok: false, error: friendly(error) };
  if (!data.length) return { ok: false, error: "Ce produit n'est pas dans ta boutique." };
  const files = [data[0].image_path as string | null, ...((data[0].gallery as string[]) ?? [])].filter(ownFile(viewer.id));
  if (files.length) await supabase.storage.from("products").remove(files as string[]);
  revalidatePath("/", "layout");
  return { ok: true, message: "Produit supprimé." };
}

export async function setAvailable(id: string, available: boolean): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer || !UUID.test(id)) return { ok: false, error: "Produit introuvable." };
  const supabase = await createClient();
  const patch: Record<string, unknown> = { available };
  if (!available) patch.available_until = null;
  const { data, error } = await supabase.from("products").update(patch).eq("id", id).select("id, stock");
  if (error) return { ok: false, error: friendly(error) };
  if (!data.length) return { ok: false, error: "Ce produit n'est pas dans ta boutique." };
  revalidatePath("/", "layout");
  return { ok: true, message: available ? "Remis en vente. Les personnes en attente sont prévenues." : "Marqué indisponible." };
}

/** « 1 vendu » : le stock baisse, le produit se coupe tout seul à zéro. */
export async function soldOne(id: string): Promise<ActionResult<{ stock: number }>> {
  const viewer = await getViewer();
  if (!viewer || !UUID.test(id)) return { ok: false, error: "Produit introuvable." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sold_one", { p_product: id });
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/", "layout");
  return { ok: true, data: { stock: Number(data) }, message: Number(data) === 0 ? "Dernier vendu : produit coupé." : "Stock mis à jour." };
}
