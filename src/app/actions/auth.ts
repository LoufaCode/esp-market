"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { codeSchema, emailSchema } from "@/lib/validation";
import { clientIp, hashKey, safeNext } from "@/lib/server/fingerprint";
import type { ActionResult } from "./result";

/** Étape 1 : envoie un code à 6 chiffres par e-mail (inscription et connexion confondues). */
export async function sendCode(_: ActionResult<{ email: string }> | null, form: FormData): Promise<ActionResult<{ email: string }>> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, error: "Adresse e-mail invalide", fields: { email: "Adresse e-mail invalide" } };
  const email = parsed.data;
  // Limite par adresse IP (en plus des limites de Supabase Auth) : 6 envois par 10 minutes.
  const admin = createAdminClient();
  const { data: allowed } = await admin.rpc("rate_ok", { p_key: `otp:${hashKey(await clientIp())}`, p_max: 6, p_window: "10 minutes" });
  if (allowed === false) return { ok: false, error: "Trop de demandes. Attends quelques minutes avant de redemander un code." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    if (error.status === 429) return { ok: false, error: "Un code vient d'être envoyé. Attends 30 secondes avant d'en redemander un." };
    return { ok: false, error: "Impossible d'envoyer le code pour le moment. Réessaie dans un instant." };
  }
  return { ok: true, data: { email } };
}

/** Étape 2 : vérifie le code et ouvre la session. */
export async function verifyCode(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const email = emailSchema.safeParse(form.get("email"));
  const code = codeSchema.safeParse(form.get("code"));
  if (!email.success) return { ok: false, error: "Adresse e-mail invalide" };
  if (!code.success) return { ok: false, error: "Le code a 6 chiffres", fields: { code: "Le code a 6 chiffres" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: email.data, token: code.data, type: "email" });
  if (error) return { ok: false, error: "Code incorrect ou expiré. Vérifie le dernier e-mail reçu ou demande un nouveau code.", fields: { code: "Code incorrect ou expiré" } };
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next"), "/vendeur"));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
