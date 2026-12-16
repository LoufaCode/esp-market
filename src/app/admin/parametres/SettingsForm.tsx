"use client";

import { useActionState } from "react";
import { updateSettings } from "@/app/actions/admin";

export function SettingsForm({ domains, approval }: { domains: string; approval: boolean }) {
  const [state, action, pending] = useActionState(updateSettings, null);
  return (
    <form action={action} className="box grid max-w-2xl gap-5 p-5">
      <div className="grid gap-1.5">
        <label htmlFor="domains" className="font-medium">
          Domaines e-mail de l&apos;école
        </label>
        <input id="domains" name="domains" defaultValue={domains} className="field" placeholder="esp.sn, ucad.edu.sn" aria-describedby="domains-help" />
        <p id="domains-help" className="text-sm text-ink-soft">
          Une personne qui se connecte avec une adresse de ces domaines est vérifiée automatiquement. À ne remplir qu&apos;avec des domaines confirmés par l&apos;école.
        </p>
      </div>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="approval" defaultChecked={approval} className="mt-1 h-5 w-5" />
        <span>
          <span className="font-medium">Valider les nouvelles boutiques</span>
          <span className="block text-sm text-ink-soft">Recommandé : une boutique d&apos;un compte non vérifié reste invisible jusqu&apos;à validation.</span>
        </span>
      </label>
      {state && (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm font-medium text-ok" : "field-error"}>
          {state.ok ? state.message : state.error}
        </p>
      )}
      <button className="btn btn-madd w-fit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
