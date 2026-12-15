"use client";

import { rv } from "@/lib/motion";
import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { isLive, photo } from "@/lib/catalog";
import type { PhotoId } from "@/lib/photos";
import { useStore } from "@/lib/store";
import { ProductCard, ShopLogo } from "@/components/ProductCard";
import { Carousel } from "@/components/Carousel";
import { Img } from "@/components/Img";
import type { Product } from "@/lib/types";

const SLIDES: { img: PhotoId; kicker: string; title: string; href: string; cta: string }[] = [
  { img: "etudiants", kicker: "Le marché de l'ESP", title: "Tout ce que le campus vend, au même endroit.", href: "/recherche", cta: "Découvrir" },
  { img: "jus-madd", kicker: "Madd & Co", title: "Jus de madd frais, tous les midis.", href: "/p/p-2", cta: "Commander" },
  { img: "casio", kicker: "Tech Campus", title: "Casio fx-991 à 6 000 FCFA au lieu de 9 000.", href: "/p/p-14", cta: "Voir l'offre" },
];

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
      <Hero />

      <div className="relative z-10 mx-auto -mt-24 max-w-7xl px-3 sm:-mt-40 sm:px-4 lg:-mt-56">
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

function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const DURATION = 6000;
  const go = (d: number) => setI((x) => (x + d + SLIDES.length) % SLIDES.length);
  return (
    <div
      className={`relative h-[320px] overflow-hidden bg-navy sm:h-[440px] lg:h-[540px] ${paused ? "paused" : ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {SLIDES.map((sl, k) => (
        <div
          key={k}
          aria-hidden={k !== i}
          className={`absolute inset-0 transition-opacity duration-1000 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <div className="parallax absolute inset-0">
            {/* key : la photo rejoue son lent zoom à chaque passage */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={k === i ? `on-${i}` : "off"} src={photo(sl.img)} alt="" className={`h-full w-full object-cover ${k === i ? "kenburns" : ""}`} />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-page via-page/60 to-transparent" />
          {k === i && (
            <div key={i} className="absolute inset-x-0 top-12 mx-auto max-w-7xl px-5 sm:top-20 sm:px-8">
              <p className="rise text-sm font-semibold uppercase tracking-[0.14em] text-madd" style={{ "--i": 0 } as React.CSSProperties}>
                {sl.kicker}
              </p>
              <p className="rise mt-2 max-w-lg text-[26px] font-bold leading-[1.1] tracking-tight text-white sm:text-5xl" style={{ "--i": 1 } as React.CSSProperties}>
                {sl.title}
              </p>
              <Link href={sl.href} className="rise btn btn-madd mt-6 hidden px-6 py-3 sm:inline-flex" style={{ "--i": 2 } as React.CSSProperties}>
                {sl.cta} <ChevronRight size={18} />
              </Link>
            </div>
          )}
        </div>
      ))}

      {/* Barres de progression : une par diapo, cliquables */}
      <div className="absolute inset-x-0 top-4 mx-auto flex max-w-7xl gap-2 px-5 sm:top-8 sm:px-8">
        {SLIDES.map((sl, k) => (
          <button key={k} onClick={() => setI(k)} aria-label={`Diapo ${k + 1}`} className="group/dot py-2">
            <span className="block h-1 w-10 overflow-hidden rounded-full bg-white/30 transition-colors group-hover/dot:bg-white/50 sm:w-14">
              {k === i && (
                <span
                  key={i}
                  className="grow block h-full rounded-full bg-white"
                  style={{ animationDuration: `${DURATION}ms` }}
                  onAnimationEnd={() => go(1)}
                />
              )}
              {k < i && <span className="block h-full bg-white/80" />}
            </span>
          </button>
        ))}
      </div>

      <button onClick={() => go(-1)} aria-label="Précédent" className="absolute left-3 top-28 hidden h-12 w-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition duration-300 hover:scale-110 hover:bg-white/25 sm:grid">
        <ChevronLeft size={26} />
      </button>
      <button onClick={() => go(1)} aria-label="Suivant" className="absolute right-3 top-28 hidden h-12 w-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition duration-300 hover:scale-110 hover:bg-white/25 sm:grid">
        <ChevronRight size={26} />
      </button>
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
