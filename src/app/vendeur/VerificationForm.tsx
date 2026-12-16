"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions/result";

/** Étudiant sans adresse de l'école : il indique sa promo, un membre de l'équipe vérifie. */
export function VerificationForm({ action }: { action: (p: ActionResult | null, f: FormData) => Promise<ActionResult> }) {
  const [state, formAction, pending] = useActionState(action, null);
  if (state?.ok) return <p role="status" className="text-sm font-medium">{state.message}</p>;
  return (
    <form action={formAction} className="grid gap-2">
      <label htmlFor="verif-note" className="text-sm">
        Accélère la validation : indique ta promo, ta filière et un moyen de te reconnaître (ex. délégué de promo qui peut confirmer).
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="verif-note" name="note" maxLength={300} required className="field flex-1 text-ink" placeholder="DIC1 Informatique, déléguée : Awa N." />
        <button className="btn btn-navy" disabled={pending}>
          {pending ? "Envoi…" : "Demander la vérification"}
        </button>
      </div>
      {state && !state.ok && (
        <p role="alert" className="field-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
