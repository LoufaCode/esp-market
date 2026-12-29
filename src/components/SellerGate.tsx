"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import type { MyShop } from "@/lib/types";
import { Gate } from "./Gate";

export function SellerGate({ title, children }: { title: string; children: (me: MyShop) => React.ReactNode }) {
  const { shop } = useStore();
  return (
    <Gate why="Connecte-toi pour gérer ta boutique.">
      {() => (
        <div className="wrap max-w-5xl pt-4">
          <Link href="/vendeur" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-page pl-3 pr-4 text-[15px] font-semibold hover:text-madd-dark active:scale-95">
            <ArrowLeft size={20} aria-hidden="true" />
            Retour à ma boutique
          </Link>
          <h1 className="mb-5 mt-3 text-2xl font-bold sm:text-3xl">{title}</h1>
          {shop ? children(shop) : <p>Ouvre d&apos;abord ta boutique.</p>}
        </div>
      )}
    </Gate>
  );
}
