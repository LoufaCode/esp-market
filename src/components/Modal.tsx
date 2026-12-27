"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Une feuille par-dessus la page (monte du bas sur téléphone, à droite sinon).
 * <dialog> du navigateur : le reste devient inerte, Échap ferme, et le focus revient au bouton d'origine.
 */
export function Modal({ title, close, foot, children }: { title: string; close: () => void; foot?: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    const from = document.activeElement as HTMLElement | null;
    if (d && !d.open) d.showModal();
    return () => {
      d?.close();
      from?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex max-h-[92dvh] flex-col sm:h-full sm:max-h-none">
        <div className="flex items-center justify-between border-b border-line py-2 pl-5 pr-2">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Fermer" onClick={close} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-page">
            <X size={22} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {foot && <div className="border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{foot}</div>}
      </div>
    </dialog>
  );
}
