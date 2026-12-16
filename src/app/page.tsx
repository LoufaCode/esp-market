"use client";

import { rv } from "@/lib/motion";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { isLive, photo } from "@/lib/catalog";
import type { PhotoId } from "@/lib/photos";
import { useStore } from "@/lib/store";
import { ProductCard, ShopLogo } from "@/components/ProductCard";
import { Carousel } from "@/components/Carousel";
import { HomeHero } from "@/components/HomeHero";
import { Img } from "@/components/Img";
import type { Product } from "@/lib/types";

const TILES: { title: string; href: string; items: { label: string; img: PhotoId; href: string }[] }[] = [
  {
    title: "Manger entre deux cours",
    href: "/recherche?cat=manger",
    items: [
      { label: "Fataya", img: "fataya", href: "/p/p-5" },
      { label: "Beignets", img: "beignets", href: "/p/p-6" },
      { label: "Thiakry", img: "thiakry", href: "/p/p-7" },
      { label: "Nems", img: "nems", href: "/p/p-8" },
    ],
  },
  {
    title: "Boissons fraîches",
    href: "/recherche?cat=boissons",
    items: [
      { label: "Jus de madd", img: "jus-madd", href: "/p/p-2" },
      { label: "Bissap", img: "bissap", href: "/p/p-3" },
      { label: "Bouye", img: "bouye", href: "/p/p-4" },
      { label: "Café Touba", img: "cafe-touba", href: "/p/p-17" },
    ],
  },
  {
    title: "Pour tes cours",
    href: "/recherche?cat=impression",
    items: [
      { label: "Impression", img: "impression", href: "/p/p-9" },
      { label: "Reliure", img: "reliure", href: "/p/p-10" },
      { label: "Calculatrice", img: "casio", href: "/p/p-14" },
      { label: "Cours de RDM", img: "cours", href: "/p/p-16" },
    ],
  },
  {
    title: "Mode et tech",
    href: "/recherche?cat=mode",
    items: [
      { label: "Sacs en wax", img: "tote", href: "/p/p-11" },
      { label: "Bijoux", img: "bijoux", href: "/p/p-12" },
      { label: "Chargeurs", img: "chargeur", href: "/p/p-13" },
      { label: "Écouteurs", img: "ecouteurs", href: "/p/p-15" },
    ],
  },
];

export default function Home() {
  const s = useStore();
  const vendorOf = (id: string) => s.vendors.find((v) => v.id === id);
  const live = s.products.filter((p) => isLive(p, vendorOf(p.vendorId)));
  const top = [...s.products].sort((a, b) => b.orders - a.orders);
  const deals = s.products.filter((p) => p.oldPrice && p.oldPrice > p.price);
  const cheap = live.filter((p) => p.price <= 500).sort((a, b) => a.price - b.price);

  return (
    <div>
      <HomeHero />

      <div className="relative z-10 mx-auto mt-8 max-w-7xl px-3 sm:mt-12 sm:px-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TILES.map((t, k) => (
            <div key={t.title} {...rv(k)} className="box lift flex flex-col p-3 sm:p-4">
              <h2 className="text-[15px] font-bold leading-tight sm:text-lg">{t.title}</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
                {t.items.map((it) => (
                  <Link key={it.label} href={it.href} className="group">
                    <span className="zoom skeleton relative block aspect-square overflow-hidden rounded-[10px]">
                      <Img src={photo(it.img)} className="h-full w-full object-cover" />
                      <span className="absolute inset-0 bg-navy/0 transition-colors duration-300 group-hover:bg-navy/10" />
                    </span>
                    <span className="mt-1 block truncate text-xs text-ink-soft transition-colors group-hover:text-ink sm:text-sm">{it.label}</span>
                  </Link>
                ))}
              </div>
              <Link href={t.href} className="group/more mt-3 inline-flex w-fit items-center gap-1 text-sm font-semibold text-madd-dark">
                <span className="link-draw">Tout voir</span>
                <ChevronRight size={15} className="transition-transform duration-300 group-hover/more:translate-x-1" />
              </Link>
            </div>
          ))}
        </div>

        <Row title="Disponible maintenant" href="/recherche?dispo=1" items={live} />
        <Row title="Les plus demandés cette semaine" href="/recherche" items={top} />
        {deals.length > 0 && <Row title="Petits prix" href="/recherche?max=500" items={[...deals, ...cheap]} />}

        <section className="mt-10">
          <h2 {...rv()} className="mb-3 text-xl font-bold sm:text-2xl">
            Boutiques du campus
          </h2>
          <Carousel className="-mx-3 flex gap-3 px-3 pb-3 pt-1 sm:mx-0 sm:px-0">
            {s.vendors.map((v, k) => {
              const star = s.products.find((p) => p.vendorId === v.id);
              return (
                <Link
                  key={v.id}
                  href={`/v/${v.slug}`}
                  {...rv()}
                  style={{ "--i": k } as React.CSSProperties}
                  className="box lift group w-52 shrink-0 snap-start overflow-hidden"
                >
                  <span className="zoom skeleton relative block aspect-[4/3] overflow-hidden">
                    {star?.image && <Img src={star.image} className="h-full w-full object-cover" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  </span>
                  <span className="flex items-center gap-2.5 p-3">
                    <ShopLogo vendor={v} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{v.shopName}</span>
                      <span className={`flex items-center gap-1.5 text-xs ${v.selling ? "text-ok" : "text-ink-soft"}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${v.selling ? "bg-ok" : "bg-ink-soft/50"}`} />
                        {v.selling ? "Ouvert" : "Fermé"}
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </Carousel>
        </section>

        <section {...rv(0, "zoom")} className="group relative mt-10 overflow-hidden rounded-[20px] bg-navy text-white">
          <span className="zoom absolute inset-0">
            <Img src={photo("campus")} className="h-full w-full object-cover opacity-35" />
          </span>
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/70 to-transparent" />
          <div className="relative max-w-xl p-6 sm:p-12">
            <h2 className="text-2xl font-bold leading-tight sm:text-4xl">Tu vends quelque chose ?</h2>
            <p className="mt-2 text-white/80">Ouvre ta boutique gratuitement. Tout le campus te trouve.</p>
            <Link href="/vendeur" className="btn btn-madd mt-6 px-6 py-3">
              Ouvrir ma boutique <ChevronRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function Row({ title, href, items }: { title: string; href: string; items: Product[] }) {
  if (!items.length) return null;
  const list = items.filter((p, k) => items.findIndex((x) => x.id === p.id) === k).slice(0, 12);
  return (
    <section className="mt-10">
      <div {...rv()} className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        <Link href={href} className="group/more inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-madd-dark">
          <span className="link-draw">Tout voir</span>
          <ChevronRight size={15} className="transition-transform duration-300 group-hover/more:translate-x-1" />
        </Link>
      </div>
      <Carousel className="-mx-3 grid auto-cols-[46%] grid-flow-col gap-3 px-3 pb-3 pt-1 sm:mx-0 sm:auto-cols-[calc((100%-3.75rem)/6)] sm:px-0">
        {list.map((p, k) => (
          <div key={p.id} {...rv(Math.min(k, 6))} className="grid snap-start">
            <ProductCard product={p} />
          </div>
        ))}
      </Carousel>
    </section>
  );
}
