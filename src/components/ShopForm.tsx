"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { SHOP_COLORS } from "@/lib/catalog";
import type { ActionResult } from "@/app/actions/result";
import { ShopLogo } from "./ProductCard";
import { Field } from "./Field";
import { toast } from "./Toast";

export type ShopDraft = { shopName: string; firstName: string; promo: string; bio: string; whatsapp: string; color: string };

const COLOR_NAMES: Record<string, string> = {
  "#ff6b1a": "orange",
  "#d6336c": "framboise",
  "#1c64f2": "bleu",
  "#2e8540": "vert",
  "#7048e8": "violet",
  "#b7791f": "ocre",
  "#282828": "noir",
};

/** Formulaire de boutique (création et modification), avec aperçu et erreurs par champ. */
export function ShopForm({
  initial,
  submit,
  action,
  withConsent = false,
}: {
  initial?: ShopDraft;
  submit: string;
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  withConsent?: boolean;
}) {
  const [d, setD] = useState<ShopDraft>(initial ?? { shopName: "", firstName: "", promo: "", bio: "", whatsapp: "", color: SHOP_COLORS[0] });
  const [state, formAction, pending] = useActionState(async (prev: ActionResult | null, form: FormData) => {
    const r = await action(prev, form);
    if (r.ok && r.message) toast(r.message);
    return r;
  }, null);
  const err = state && !state.ok ? (state.fields ?? {}) : {};
  const up = (patch: Partial<ShopDraft>) => setD((x) => ({ ...x, ...patch }));

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <div className="flex items-center gap-3 rounded-xl bg-page p-3" aria-hidden="true">
        <ShopLogo vendor={{ shopName: d.shopName || "Ma boutique", color: d.color }} size={48} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{d.shopName || "Ma boutique"}</p>
          <p className="truncate text-sm text-ink-soft">{[d.firstName, d.promo].filter(Boolean).join(" · ") || "Ton prénom · ta promo"}</p>
        </div>
      </div>

      <Field label="Nom de la boutique" error={err.shopName}>
        {(p) => <input {...p} name="shopName" className="field" value={d.shopName} maxLength={60} onChange={(e) => up({ shopName: e.target.value })} placeholder="Madd & Co" required />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom" error={err.firstName}>
          {(p) => <input {...p} name="firstName" autoComplete="given-name" className="field" value={d.firstName} maxLength={40} onChange={(e) => up({ firstName: e.target.value })} required />}
        </Field>
        <Field label="Promo (facultatif)" error={err.promo}>
          {(p) => <input {...p} name="promo" className="field" value={d.promo} maxLength={60} onChange={(e) => up({ promo: e.target.value })} placeholder="DIT1 Génie civil" />}
        </Field>
      </div>
      <Field label="Numéro WhatsApp" error={err.whatsapp} hint="Les acheteurs t'écriront sur ce numéro. Sans indicatif, on considère un numéro sénégalais (+221).">
        {(p) => (
          <input {...p} name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" className="field" value={d.whatsapp} onChange={(e) => up({ whatsapp: e.target.value })} placeholder="77 123 45 67" required />
        )}
      </Field>
      <Field label="Ce que tu vends (facultatif)" error={err.bio}>
        {(p) => <input {...p} name="bio" className="field" value={d.bio} maxLength={200} onChange={(e) => up({ bio: e.target.value })} placeholder="Madd et jus frais tous les midis" />}
      </Field>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium text-ink-soft">Couleur de la boutique</legend>
        <input type="hidden" name="color" value={d.color} />
        <div className="flex flex-wrap gap-2">
          {SHOP_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => up({ color: c })}
              aria-label={`Couleur ${COLOR_NAMES[c] ?? c}`}
              aria-pressed={d.color === c}
              className={`h-11 w-11 rounded-full ring-offset-2 ${d.color === c ? "ring-2 ring-ink" : ""}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </fieldset>
      {withConsent && (
        <div className="grid gap-1">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" name="consent" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-madd-strong)]" aria-describedby={err.consent ? "consent-error" : undefined} />
            <span>
              J&apos;accepte les{" "}
              <Link href="/conditions" target="_blank" className="font-semibold underline">
                conditions d&apos;utilisation
              </Link>{" "}
              et j&apos;ai lu la{" "}
              <Link href="/confidentialite" target="_blank" className="font-semibold underline">
                politique de confidentialité
              </Link>
              . Mon prénom, ma promo et mon numéro WhatsApp seront visibles par les visiteurs.
            </span>
          </label>
          {err.consent && (
            <p id="consent-error" className="field-error">
              {err.consent}
            </p>
          )}
        </div>
      )}
      {state && !state.ok && (
        <p role="alert" className="field-error">
          {state.error}
        </p>
      )}
      <button className="btn btn-madd mt-2 py-3.5" disabled={pending}>
        {pending ? "Enregistrement…" : submit}
      </button>
    </form>
  );
}
