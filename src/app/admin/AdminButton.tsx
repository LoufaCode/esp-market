"use client";

import { useTransition } from "react";
import { toast } from "@/components/Toast";
import type { ActionResult } from "@/app/actions/result";

/** Bouton d'action d'administration ; demande un motif quand la décision touche quelqu'un. */
export function AdminButton({
  run,
  label,
  askReason,
  confirmText,
  tone = "ghost",
}: {
  run: (reason?: string) => Promise<ActionResult>;
  label: string;
  askReason?: string;
  confirmText?: string;
  tone?: "ghost" | "danger" | "ok";
}) {
  const [pending, start] = useTransition();
  const cls = tone === "danger" ? "bg-bad text-white" : tone === "ok" ? "btn-wa" : "btn-ghost";
  return (
    <button
      type="button"
      disabled={pending}
      className={`btn ${cls} px-3 py-1.5 text-sm`}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        let reason: string | undefined;
        if (askReason) {
          const r = prompt(askReason);
          if (r === null) return;
          reason = r;
        }
        start(async () => {
          const res = await run(reason);
          toast(res.ok ? (res.message ?? "Fait.") : res.error, res.ok ? "ok" : "error");
        });
      }}
    >
      {pending ? "…" : label}
    </button>
  );
}
