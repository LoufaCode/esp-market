"use client";

import { useState } from "react";
import { act, logged } from "@/lib/store";

const REASONS = { arnaque: "Arnaque", interdit: "Produit interdit", faux: "Photo ou description fausse", prix: "Prix différent à la remise", autre: "Autre chose" };

export function ReportButton({ shopId, productId }: { shopId: string; productId?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<keyof typeof REASONS | "">("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open)
    return (
      <button className="min-h-11 text-sm text-ink-soft underline underline-offset-2 hover:text-ink" onClick={async () => (await logged()) && setOpen(true)}>
        Signaler un problème
      </button>
    );
  return (
    <form
      className="grid gap-2 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        if (await act("report", { p_shop: shopId, p_product: productId ?? null, p_reason: reason, p_details: details }, "Merci, on regarde ça.")) setOpen(false);
        setBusy(false);
      }}
    >
      <label className="grid gap-1.5 font-medium">
        Motif
      <select className="field" required value={reason} onChange={(e) => setReason(e.target.value as keyof typeof REASONS)}>
        <option value="" disabled>
          Choisir un motif
        </option>
        {Object.entries(REASONS).map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
      </label>
      <label className="grid gap-1.5 font-medium">
        Détails (facultatif)
      <textarea className="field" maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Que s'est-il passé ?" />
      </label>
      <div className="flex gap-2">
        <button className="btn btn-navy btn-sm flex-1" disabled={busy}>{busy ? "Envoi…" : "Envoyer"}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Annuler
        </button>
      </div>
    </form>
  );
}
