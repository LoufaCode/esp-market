"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import type { MyShop } from "@/lib/types";
import { Gate } from "./Gate";

export function SellerGate({ title, children }: { title: string; children: (me: MyShop) => React.ReactNode }) {
  const { shop } = useStore();
  return (
    <Gate why="Connecte-toi pour gérer ta boutique.">
      {() => (
        <div className="wrap max-w-5xl pt-4">
          <Link href="/vendeur" className="text-sm text-ink-soft hover:underline">
            Retour à ma boutique
          </Link>
          <h1 className="mb-5 mt-1 text-2xl font-bold sm:text-3xl">{title}</h1>
          {shop ? children(shop) : <p>Ouvre d&apos;abord ta boutique.</p>}
        </div>
      )}
    </Gate>
  );
}
