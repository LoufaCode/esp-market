"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "./Toast";

/** Partage natif sur téléphone, sinon copie du lien ; un échec de copie est signalé, pas masqué. */
export function ShareButton({ url, title, className = "btn btn-ghost w-full" }: { url: string; title: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const full = new URL(url, window.location.origin).toString();
        try {
          if (navigator.share) {
            await navigator.share({ title, url: full });
          } else {
            await navigator.clipboard.writeText(full);
            toast("Lien copié. Colle-le dans WhatsApp.");
          }
        } catch (e) {
          if ((e as Error).name !== "AbortError") {
            window.prompt("Copie ce lien :", full);
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      <Share2 size={17} aria-hidden="true" /> Partager
    </button>
  );
}
