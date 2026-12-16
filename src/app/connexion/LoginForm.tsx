"use client";

import { useActionState, useState } from "react";
import { sendCode, verifyCode } from "@/app/actions/auth";

export function LoginForm({ next }: { next: string }) {
  const [sent, sendAction, sending] = useActionState(sendCode, null);
  const [checked, verifyAction, verifying] = useActionState(verifyCode, null);
  const [edit, setEdit] = useState(false);
  const email = sent?.ok && !edit ? sent.data?.email : null;

  if (!email) {
    return (
      <form action={(f) => { setEdit(false); return sendAction(f); }} className="box grid gap-4 p-5" noValidate>
        <div className="grid gap-1.5">
          <label htmlFor="email" className="text-sm font-medium text-ink-soft">
            Ton adresse e-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            defaultValue={sent?.ok ? sent.data?.email : ""}
            className="field"
            aria-invalid={sent && !sent.ok ? true : undefined}
            aria-describedby="email-help email-error"
          />
          <p id="email-help" className="text-xs text-ink-soft">
            Utilise ton adresse de l&apos;école si tu en as une : ta boutique est alors validée tout de suite.
          </p>
          {sent && !sent.ok && (
            <p id="email-error" role="alert" className="field-error">
              {sent.error}
            </p>
          )}
        </div>
        <button className="btn btn-madd py-3" disabled={sending}>
          {sending ? "Envoi du code…" : "Recevoir mon code"}
        </button>
      </form>
    );
  }

  return (
    <form action={verifyAction} className="box grid gap-4 p-5">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next} />
      <p role="status" className="text-sm">
        Code envoyé à <strong>{email}</strong>. Regarde aussi dans les courriers indésirables.
      </p>
      <div className="grid gap-1.5">
        <label htmlFor="code" className="text-sm font-medium text-ink-soft">
          Code à 6 chiffres
        </label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          className="field text-center text-2xl tracking-[0.4em]"
          aria-invalid={checked && !checked.ok ? true : undefined}
          aria-describedby={checked && !checked.ok ? "code-error" : undefined}
        />
        {checked && !checked.ok && (
          <p id="code-error" role="alert" className="field-error">
            {checked.error}
          </p>
        )}
      </div>
      <button className="btn btn-madd py-3" disabled={verifying}>
        {verifying ? "Vérification…" : "Me connecter"}
      </button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" className="min-h-11 text-ink-soft underline" onClick={() => setEdit(true)}>
          Changer d&apos;adresse
        </button>
        <button type="submit" formAction={sendAction} formNoValidate className="min-h-11 text-ink-soft underline" disabled={sending}>
          Renvoyer un code
        </button>
      </div>
    </form>
  );
}
