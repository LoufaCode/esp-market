"use client";

import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { inkOn } from "@/lib/catalog";
import type { CategoryId, Product } from "@/lib/types";
import { Carousel } from "./Carousel";
import { Jaay } from "./Jaay";
import { ProductCard } from "./ProductCard";

/** Une couleur par rayon : on reconnaît où l'on est sans lire. */
export const TONES: Record<CategoryId, string> = {
  manger: "#d9480f",
  boissons: "#0b8a4a",
  mode: "#6741d9",
  chaussures: "#1c64f2",
  beaute: "#d6336c",
  maison: "#0f766e",
  tech: "#26335f",
  fournitures: "#ffc21a",
  services: "#0c7f97",
};

/** Une grande boîte de couleur avec ses cartes blanches. `half` : deux boîtes côte à côte sur ordinateur. */
export function Shelf({ title, color, href, items, half, grid, onClose }: { title: string; color: string; href?: string; items: Product[]; half?: boolean; grid?: boolean; onClose?: () => void }) {
  if (!items.length) return null;
  const card = (p: Product) => (
    <div key={p.id} className={`min-w-0 rounded-xl bg-paper p-2 text-ink ${grid ? "" : "snap-start"}`}>
      <ProductCard product={p} />
    </div>
  );
  return (
    <section className={`shelf ${half ? "" : "lg:col-span-2"}`} style={{ background: color, color: inkOn(color) }}>
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        <span className="flex items-center gap-2">
          {href && (
            <Link href={href} className="shelf-more">
              Voir plus <ArrowRight size={16} />
            </Link>
          )}
          {onClose && (
            <button type="button" aria-label="Revenir à toutes les catégories" onClick={onClose} className="shelf-more !px-2">
              <X size={18} />
            </button>
          )}
        </span>
      </div>
      {grid ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5 xl:grid-cols-6">{items.map(card)}</div>
      ) : (
        <Carousel className={`grid auto-cols-[44%] grid-flow-col gap-2.5 sm:gap-3 sm:auto-cols-[calc((100%-1.5rem)/3)] ${half ? "" : "lg:auto-cols-[calc((100%-3rem)/5)] xl:auto-cols-[calc((100%-3.75rem)/6)]"}`}>
          {items.slice(0, 12).map(card)}
          {half && items.length < 3 && (
            <Link href="/vendeur" className={`flex min-w-0 snap-start flex-col items-center justify-end overflow-hidden rounded-xl bg-[#ffc21a] p-3 pb-0 text-center text-[#0f1a3c] ${items.length === 1 ? "sm:col-span-2" : ""}`}>
              <span className="display text-xl leading-tight sm:text-2xl">Ton produit ici ?</span>
              <span className="mt-1 text-sm font-semibold underline underline-offset-2">Je vends</span>
              <Jaay pose="coucou" className="mt-2 w-24 sm:w-32" />
            </Link>
          )}
        </Carousel>
      )}
    </section>
  );
}
