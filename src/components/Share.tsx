"use client";

import { toast } from "@/lib/store";

/** Partage du téléphone s'il existe, sinon copie du lien. */
export function ShareButton({ title, path, className = "btn btn-ghost", children = "Partager" }: { title: string; path?: string; className?: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const url = path ? window.location.origin + path : window.location.href;
        try {
          if (navigator.share) await navigator.share({ title, url });
          else {
            await navigator.clipboard.writeText(url);
            toast("Lien copié");
          }
        } catch {
          // partage fermé sans choisir
        }
      }}
    >
      {children}
    </button>
  );
}
