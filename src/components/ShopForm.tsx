"use client";

import { useState } from "react";
import { SHOP_COLORS } from "@/lib/catalog";
import type { Vendor } from "@/lib/types";
import { ShopLogo } from "./ProductCard";

export type ShopDraft = Pick<Vendor, "shopName" | "firstName" | "promo" | "bio" | "whatsapp" | "color">;

/** Formulaire de boutique (création et modification), avec aperçu en direct. */
export function ShopForm({ initial, submit, onSubmit }: { initial?: ShopDraft; submit: string; onSubmit: (d: ShopDraft) => void }) {
  const [d, setD] = useState<ShopDraft>(
    initial ?? { shopName: "", firstName: "", promo: "", bio: "", whatsapp: "", color: SHOP_COLORS[0] },
  );
  const up = (patch: Partial<ShopDraft>) => setD((x) => ({ ...x, ...patch }));
  const phone = d.whatsapp.replace(/\D/g, "");
  const valid = d.shopName.trim() && d.firstName.trim() && phone.length >= 9;

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        // Numéro sénégalais à 9 chiffres : on ajoute l'indicatif.
        onSubmit({ ...d, whatsapp: phone.length === 9 ? `221${phone}` : phone });
      }}
    >
      <div className="flex items-center gap-3 rounded-xl bg-page p-3">
        <ShopLogo vendor={{ shopName: d.shopName || "Ma boutique", color: d.color }} size={48} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{d.shopName || "Ma boutique"}</p>
          <p className="truncate text-sm text-ink-soft">{[d.firstName, d.promo].filter(Boolean).join(" · ") || "Ton prénom · ta promo"}</p>
        </div>
      </div>

      <Field label="Nom de la boutique">
        <input className="field" value={d.shopName} onChange={(e) => up({ shopName: e.target.value })} placeholder="Madd & Co" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom">
          <input className="field" value={d.firstName} onChange={(e) => up({ firstName: e.target.value })} />
        </Field>
        <Field label="Promo (facultatif)">
          <input className="field" value={d.promo} onChange={(e) => up({ promo: e.target.value })} placeholder="DIT1 Génie civil" />
        </Field>
      </div>
      <Field label="Numéro WhatsApp">
        <div className="flex items-center rounded-[10px] border-[1.5px] border-line bg-white focus-within:border-madd">
          <span className="border-r border-line px-3 text-sm font-semibold text-ink-soft">+221</span>
          <input className="min-w-0 flex-1 bg-transparent px-3 py-2.5 outline-none" inputMode="tel" value={d.whatsapp} onChange={(e) => up({ whatsapp: e.target.value })} placeholder="77 123 45 67" />
        </div>
      </Field>
      <Field label="Ce que tu vends (facultatif)">
        <input className="field" value={d.bio} onChange={(e) => up({ bio: e.target.value })} placeholder="Madd et jus frais tous les midis" />
      </Field>
      <Field label="Couleur de la boutique">
        <div className="flex flex-wrap gap-2">
          {SHOP_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => up({ color: c })}
              aria-label={`Couleur ${c}`}
              className={`h-8 w-8 rounded-full ring-offset-2 transition ${d.color === c ? "scale-110 ring-2 ring-ink" : "hover:scale-105"}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </Field>
      <button className="btn btn-madd mt-2 py-3.5" disabled={!valid}>
        {submit}
      </button>
    </form>
  );
}

export function Field({ label, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      {children}
    </div>
  );
}
