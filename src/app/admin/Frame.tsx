import { Suspense } from "react";

export function AdminFrame({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {intro && <p className="mt-1 max-w-3xl text-sm text-ink-soft">{intro}</p>}
      </div>
      <Suspense fallback={<div className="skeleton h-64 rounded-2xl" aria-busy="true" />}>{children}</Suspense>
    </div>
  );
}

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Dakar", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
