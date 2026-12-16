"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions/result";

/** Action irréversible : il faut taper un mot de confirmation. */
export function ConfirmForm({ action, word, button }: { action: (p: ActionResult | null, f: FormData) => Promise<ActionResult>; word: string; button: string }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="mt-3 grid gap-2 sm:flex sm:items-start">
      <div className="grid flex-1 gap-1">
        <label htmlFor={`confirm-${word}`} className="text-sm">
          Écris <strong>{word}</strong> pour confirmer
        </label>
        <input id={`confirm-${word}`} name="confirm" autoComplete="off" className="field" aria-invalid={state && !state.ok ? true : undefined} />
        {state && !state.ok && (
          <p role="alert" className="field-error">
            {state.error}
          </p>
        )}
      </div>
      <button className="btn bg-bad text-white sm:mt-6" disabled={pending}>
        {pending ? "…" : button}
      </button>
    </form>
  );
}
