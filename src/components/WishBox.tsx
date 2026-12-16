"use client";

import { useActionState, useState } from "react";
import { addWish } from "@/app/actions/social";

/** « Je cherche… » : ce que personne ne vend encore. Sans compte, 5 demandes par jour. */
export function WishBox({ initial = "" }: { initial?: string }) {
  const [text, setText] = useState(initial);
  const [state, action, pending] = useActionState(addWish, null);
  if (state?.ok) return <p role="status" className="text-sm font-medium text-ok">{state.message}</p>;
  return (
    <form action={action} className="grid gap-1.5">
      <div className="flex gap-2">
        <label htmlFor="wish-text" className="sr-only">
          Ce que tu cherches
        </label>
        <input
          id="wish-text"
          name="text"
          value={text}
          maxLength={80}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ce que tu cherches"
          className="field min-w-0 flex-1"
          aria-invalid={state && !state.ok ? true : undefined}
          aria-describedby={state && !state.ok ? "wish-error" : undefined}
        />
        <button className="btn btn-madd" disabled={pending || text.trim().length < 2}>
          {pending ? "Envoi…" : "Envoyer"}
        </button>
      </div>
      {state && !state.ok && (
        <p id="wish-error" role="alert" className="field-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
