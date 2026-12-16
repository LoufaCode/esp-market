"use client";

import { useRef, useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { createReport } from "@/app/actions/social";
import { REPORT_REASONS } from "@/lib/validation";
import { toast } from "./Toast";
import { loginHref } from "./LoginHint";
import { useRouter } from "next/navigation";

/** Signaler une annonce ou une boutique (connexion requise pour éviter les signalements abusifs). */
export function ReportButton({ productId = null, vendorId = null, label = "Signaler" }: { productId?: string | null; vendorId?: string | null; label?: string }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft underline-offset-2 hover:text-ink hover:underline">
        <Flag size={15} aria-hidden="true" /> {label}
      </button>
      <dialog ref={ref} aria-labelledby="report-title" className="m-auto w-[min(92vw,440px)] rounded-2xl p-0 backdrop:bg-navy/50">
        <form
          className="grid gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await createReport({ productId, vendorId, reason: String(f.get("reason") ?? ""), details: String(f.get("details") ?? "") });
              if (!r.ok) {
                if ("login" in r) return router.push(loginHref());
                setError(r.error);
                return;
              }
              ref.current?.close();
              toast(r.message ?? "Merci pour ton signalement.");
            });
          }}
        >
          <h2 id="report-title" className="text-lg font-bold">Signaler {productId ? "cette annonce" : "cette boutique"}</h2>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium text-ink-soft">Motif</legend>
            {Object.entries(REPORT_REASONS).map(([k, v]) => (
              <label key={k} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 hover:bg-page">
                <input type="radio" name="reason" value={k} required className="h-4 w-4 accent-[var(--color-madd-strong)]" />
                {v}
              </label>
            ))}
          </fieldset>
          <div className="grid gap-1.5">
            <label htmlFor="report-details" className="text-sm font-medium text-ink-soft">
              Détails (facultatif)
            </label>
            <textarea id="report-details" name="details" maxLength={500} className="field min-h-20" />
          </div>
          {error && (
            <p role="alert" className="field-error">
              {error}
            </p>
          )}
          <p className="text-xs text-ink-soft">En cas de danger immédiat, contacte directement l&apos;administration de l&apos;école ou les secours.</p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-plain" onClick={() => ref.current?.close()}>
              Annuler
            </button>
            <button className="btn btn-madd" disabled={pending}>
              {pending ? "Envoi…" : "Envoyer"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
