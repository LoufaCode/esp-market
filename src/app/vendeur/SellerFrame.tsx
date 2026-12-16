import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function SellerFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6">
      <Link href="/vendeur" className="inline-flex min-h-11 items-center gap-0.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ChevronLeft size={16} aria-hidden="true" /> Tableau de bord
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {children}
    </div>
  );
}
