"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { Carousel } from "./Carousel";
import { ProductCard } from "./ProductCard";

/** Une rangée de produits qui défile. */
export function Row({ title, href, items }: { title: string; href?: string; items: Product[] }) {
  if (!items.length) return null;
  return (
    <section className="rise mt-12">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold">{title}</h2>
        {href && (
          <Link href={href} className="more shrink-0">
            Tout voir
          </Link>
        )}
      </div>
      <Carousel className="-mx-4 grid auto-cols-[42%] grid-flow-col gap-3 px-4 sm:mx-0 sm:auto-cols-[calc((100%-4rem)/5)] sm:gap-4 sm:px-0">
        {items.slice(0, 12).map((p) => (
          <div key={p.id} className="min-w-0 snap-start">
            <ProductCard product={p} />
          </div>
        ))}
      </Carousel>
    </section>
  );
}
