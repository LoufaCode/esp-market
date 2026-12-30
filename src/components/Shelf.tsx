"use client";

import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { inkOn } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { fold } from "@/lib/vitrine";
import type { CategoryId, Product, Vendor } from "@/lib/types";
import { Carousel } from "./Carousel";
import { Jaay } from "./Jaay";
import { ProductCard, ProductImage } from "./ProductCard";

/** La couleur de chaque rayon : exactement celle de sa boule, en haut de l'accueil (fond de public/rayons/*.webp). */
export const TONES: Record<CategoryId, string> = {
  manger: "#ffc21a",
  boissons: "#9fd7b4",
  mode: "#2e8bfe",
  accessoires: "#ffc21a",
  chaussures: "#ffe9d9",
  beaute: "#ffb3c4",
  parfums: "#cdb9ff",
  jeux: "#9fd7b4",
  maison: "#ffdac2",
  tech: "#ffc21a",
  fournitures: "#9cc4ff",
  services: "#9fd7b4",
};

/** Une grande boîte de couleur avec ses cartes blanches. `half` : deux boîtes côte à côte sur ordinateur. */
export function Shelf({ title, color, href, items, half, grid, onClose }: { title: string; color: string; href?: string; items: Product[]; half?: boolean; grid?: boolean; onClose?: () => void }) {
  const vendors = useStore().vendors;
  if (!items.length) return null;
  const f = fold(items);
  const shops = f.more.flatMap((m) => {
    const v = vendors.find((x) => x.id === m.vendorId);
    return v ? [<ShopMore key={v.id} vendor={v} hidden={m.hidden} />] : [];
  });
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
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5 xl:grid-cols-6">{f.items.slice(0, 18).map(card)}{shops}</div>
      ) : (
        <Carousel className={`grid auto-cols-[44%] grid-flow-col gap-2.5 sm:gap-3 sm:auto-cols-[calc((100%-1.5rem)/3)] ${half ? "" : "lg:auto-cols-[calc((100%-3rem)/5)] xl:auto-cols-[calc((100%-3.75rem)/6)]"}`}>
          {f.items.slice(0, 12).map(card)}
          {shops}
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

/** Le reste d'une boutique, en une seule carte. */
function ShopMore({ vendor, hidden }: { vendor: Vendor; hidden: Product[] }) {
  return (
    <Link href={`/v/${vendor.slug}`} className="group flex min-w-0 snap-start flex-col rounded-xl bg-paper p-2 text-ink">
      <span className="relative block aspect-square overflow-hidden rounded-lg">
        <span className="grid h-full grid-cols-2 gap-1">
          {hidden.slice(0, 4).map((p) => (
            <ProductImage key={p.id} tiny src={p.images[0]} className="min-h-0 rounded-md" />
          ))}
        </span>
        <span className="absolute inset-0 grid place-items-center bg-[#0f1a3c]/45">
          <span className="display text-4xl text-white">+{hidden.length}</span>
        </span>
      </span>
      <span className="mt-2 block truncate px-0.5 text-sm">{vendor.shopName}</span>
      <span className="flex items-center gap-1 px-0.5 font-bold group-hover:underline">
        Voir plus <ArrowRight size={16} />
      </span>
    </Link>
  );
}
