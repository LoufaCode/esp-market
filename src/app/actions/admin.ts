"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer, UUID } from "@/lib/data";
import { friendly, type ActionResult } from "./result";

/* Chaque action vérifie le rôle ici ET dans la fonction SQL appelée (qui journalise). */

async function guard(): Promise<string | null> {
  const v = await getViewer();
  return v?.role === "admin" && v.status === "active" ? null : "Réservé à l'administration.";
}

async function call(fn: string, args: Record<string, unknown>, message: string): Promise<ActionResult> {
  const denied = await guard();
  if (denied) return { ok: false, error: denied };
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: friendly(error) };
  revalidatePath("/", "layout");
  return { ok: true, message };
}

const reasonOf = (r: unknown) => (typeof r === "string" && r.trim() ? r.trim().slice(0, 300) : null);

export async function setVendorStatus(id: string, status: "approved" | "suspended" | "pending", reason?: string) {
  if (!UUID.test(id)) return { ok: false, error: "Boutique introuvable." } as const;
  return call("admin_set_vendor_status", { p_vendor: id, p_status: status, p_reason: reasonOf(reason) },
    status === "approved" ? "Boutique validée." : status === "suspended" ? "Boutique suspendue." : "Boutique remise en attente.");
}

export async function setProductHidden(id: string, hidden: boolean, reason?: string) {
  if (!UUID.test(id)) return { ok: false, error: "Produit introuvable." } as const;
  return call("admin_set_product_hidden", { p_product: id, p_hidden: hidden, p_reason: reasonOf(reason) }, hidden ? "Annonce masquée." : "Annonce de nouveau visible.");
}

export async function setUser(id: string, patch: { status?: "active" | "suspended"; verified?: boolean; role?: "user" | "admin"; reason?: string }) {
  if (!UUID.test(id)) return { ok: false, error: "Compte introuvable." } as const;
  return call("admin_set_user", {
    p_user: id,
    p_status: patch.status ?? null,
    p_verified: patch.verified ?? null,
    p_role: patch.role ?? null,
    p_reason: reasonOf(patch.reason),
  }, "Compte mis à jour.");
}

export async function resolveReport(id: string, status: "resolved" | "dismissed", resolution?: string) {
  if (!UUID.test(id)) return { ok: false, error: "Signalement introuvable." } as const;
  return call("admin_resolve_report", { p_report: id, p_status: status, p_resolution: reasonOf(resolution) }, status === "resolved" ? "Signalement traité." : "Signalement classé sans suite.");
}

export async function setWishHidden(id: string, hidden: boolean) {
  if (!UUID.test(id)) return { ok: false, error: "Demande introuvable." } as const;
  return call("admin_set_wish_hidden", { p_wish: id, p_hidden: hidden }, hidden ? "Demande masquée." : "Demande visible.");
}

export async function updateSettings(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const domains = String(form.get("domains") ?? "")
    .split(/[\s,;]+/)
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
  const bad = domains.find((d) => !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d));
  if (bad) return { ok: false, error: `Domaine invalide : ${bad}`, fields: { domains: `Domaine invalide : ${bad}` } };
  return call("admin_update_settings", { p_domains: domains, p_require_approval: form.get("approval") === "on" }, "Paramètres enregistrés.");
}

// Variantes à arguments simples (liables avec .bind côté serveur pour les boutons).
export async function setUserStatus(id: string, status: "active" | "suspended", reason?: string) {
  return setUser(id, { status, reason });
}
export async function setUserVerified(id: string, verified: boolean) {
  return setUser(id, { verified });
}
export async function setUserRole(id: string, role: "user" | "admin") {
  return setUser(id, { role });
}
