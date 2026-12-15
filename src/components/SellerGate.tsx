"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Vendor } from "@/lib/types";

/** Les pages vendeur demandent une boutique connectée sur cet appareil. */
export function SellerGate({ title, children }: { title: string; children: (me: Vendor) => React.ReactNode }) {
  const s = useStore();
  const me = s.vendors.find((v) => v.id === s.me);
  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6">
      <Link href="/vendeur" className="inline-flex items-center gap-0.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ChevronLeft size={16} /> Tableau de bord
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {me ? (
        children(me)
      ) : (
        <p className="rounded-2xl bg-white p-5">
          Ouvre d&apos;abord ta boutique.{" "}
          <Link href="/vendeur" className="font-semibold text-madd-dark hover:underline">
            Espace vendeur
          </Link>
        </p>
      )}
    </div>
  );
}
