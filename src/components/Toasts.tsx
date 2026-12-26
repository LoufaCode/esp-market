"use client";

import { useStore } from "@/lib/store";

export function Toasts() {
  const { toast: t, user } = useStore();
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4 sm:bottom-6">
      {t && (
        <p key={t.id} className={`toast-in max-w-md rounded-[10px] px-4 py-3 text-sm font-medium text-white ${t.bad ? "bg-bad" : "bg-navy"}`}>
          {t.text}
          {t.bad && (
            <a href={user ? "/avis" : "/whatsapp"} target="_blank" className="pointer-events-auto mt-1.5 block w-fit underline underline-offset-2">
              Ça bloque encore ? Écris à l&apos;équipe
            </a>
          )}
        </p>
      )}
    </div>
  );
}
