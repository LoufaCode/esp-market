"use client";

import { useState } from "react";
import { act, logged } from "@/lib/store";

const REASONS = { arnaque: "Arnaque", interdit: "Produit interdit", faux: "Photo ou description fausse", prix: "Prix différent à la remise", autre: "Autre chose" };

export function ReportButton({ shopId, productId }: { shopId: string; productId?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<keyof typeof REASONS>("arnaque");
  const [details, setDetails] = useState("");
  if (!open)
    return (
      <button className="text-xs text-ink-soft hover:underline" onClick={async () => (await logged()) && setOpen(true)}>
        Signaler un problème
      </button>
    );
  return (
    <form
      className="grid gap-2 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act("report", { p_shop: shopId, p_product: productId ?? null, p_reason: reason, p_details: details }, "Merci, on regarde ça.")) setOpen(false);
      }}
    >
      <select className="field" aria-label="Raison" value={reason} onChange={(e) => setReason(e.target.value as keyof typeof REASONS)}>
        {Object.entries(REASONS).map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
      <textarea className="field" aria-label="Détails" maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Que s'est-il passé ?" />
      <div className="flex gap-2">
        <button className="btn btn-navy btn-sm flex-1">Envoyer</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Annuler
        </button>
      </div>
    </form>
  );
}
