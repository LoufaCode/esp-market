"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { Carousel } from "./Carousel";
import { ProductCard } from "./ProductCard";

/** Une rangée de produits qui défile. `tone` : sur une bande de couleur, pour les rangées à remarquer. */
export function Row({ title, href, items, tone: wanted }: { title: string; href?: string; items: Product[]; tone?: "navy" | "green" }) {
  if (!items.length) return null;
  const tone = items.length >= 3 ? wanted : undefined; // une bande presque vide fait triste
  const cols = tone && items.length < 5 ? { 3: "sm:auto-cols-[calc((100%-2rem)/3)]", 4: "sm:auto-cols-[calc((100%-3rem)/4)]" }[items.length] : "sm:auto-cols-[calc((100%-2rem)/3)] lg:auto-cols-[calc((100%-4rem)/5)] xl:auto-cols-[calc((100%-5rem)/6)] 2xl:auto-cols-[calc((100%-6rem)/7)]";
  return (
    <section className={`rise mt-12 ${tone ? `band band-${tone} sm:p-5` : ""}`}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="title">{title}</h2>
        {href && (
          <Link href={href} className={tone ? "band-more" : "more shrink-0"}>
            Tout voir
          </Link>
        )}
      </div>
      <Carousel className={`-mx-4 grid auto-cols-[42%] grid-flow-col gap-3 px-4 sm:mx-0 sm:gap-4 sm:px-0 ${cols}`}>
        {items.slice(0, 12).map((p) => (
          <div key={p.id} className={`min-w-0 snap-start ${tone ? "rounded-xl bg-paper p-2.5 text-ink" : ""}`}>
            <ProductCard product={p} />
          </div>
        ))}
      </Carousel>
    </section>
  );
}
