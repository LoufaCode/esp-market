"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

type T = { id: number; text: string; tone: "ok" | "error" };

/** Affiche un message de confirmation ou d'erreur, annoncé aux lecteurs d'écran. */
export function toast(text: string, tone: "ok" | "error" = "ok") {
  window.dispatchEvent(new CustomEvent("espm-toast", { detail: { text, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const { text, tone } = (e as CustomEvent<{ text: string; tone: T["tone"] }>).detail;
      const id = ++n;
      setItems((x) => [...x.slice(-2), { id, text, tone }]);
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), tone === "error" ? 7000 : 4000);
    };
    window.addEventListener("espm-toast", on);
    return () => window.removeEventListener("espm-toast", on);
  }, []);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-3 sm:bottom-6">
      {items.map((t) => (
        <div key={t.id} className="toast-in pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl bg-navy px-4 py-3 text-sm text-white shadow-[0_10px_40px_rgb(15_26_60/0.3)]">
          {t.tone === "ok" ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#3ddc84]" aria-hidden="true" /> : <AlertCircle size={18} className="mt-0.5 shrink-0 text-[#ff8a8a]" aria-hidden="true" />}
          <p className="flex-1">{t.text}</p>
          <button onClick={() => setItems((x) => x.filter((y) => y.id !== t.id))} aria-label="Fermer le message" className="-m-1 rounded-lg p-1 hover:bg-white/10">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
