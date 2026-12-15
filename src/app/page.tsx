"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { isLive, photo } from "@/lib/catalog";
import type { PhotoId } from "@/lib/photos";
import { useStore } from "@/lib/store";
import { ProductCard, ShopLogo } from "@/components/ProductCard";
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
          {TILES.map((t) => (
            <div key={t.title} className="box flex flex-col p-3 sm:p-4">
              <h2 className="text-[15px] font-semibold leading-tight tracking-tight sm:text-lg">{t.title}</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
                {t.items.map((it) => (
                  <Link key={it.label} href={it.href} className="group">
                    <span className="block aspect-square overflow-hidden rounded-lg bg-page">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo(it.img)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    </span>
                    <span className="mt-1 block truncate text-xs text-ink-soft sm:text-sm">{it.label}</span>
                  </Link>
                ))}
              </div>
              <Link href={t.href} className="mt-3 text-sm font-semibold text-madd-dark hover:underline">
                Tout voir
              </Link>
            </div>
          ))}
        </div>

        <Row title="Disponible maintenant" href="/recherche?dispo=1" items={live} />
        <Row title="Les plus demandés cette semaine" href="/recherche" items={top} />
        {deals.length > 0 && <Row title="Petits prix" href="/recherche?max=500" items={[...deals, ...cheap]} />}

        <section className="mt-8">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Boutiques du campus</h2>
          </div>
          <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 sm:mx-0 sm:px-0">
            {s.vendors.map((v) => {
              const star = s.products.find((p) => p.vendorId === v.id);
              return (
                <Link key={v.id} href={`/v/${v.slug}`} className="box group w-48 shrink-0 overflow-hidden transition hover:shadow-[0_8px_28px_rgb(15_26_60/0.12)]">
                  <span className="block aspect-[4/3] overflow-hidden bg-page">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {star?.image && <img src={star.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  </span>
                  <span className="flex items-center gap-2.5 p-3">
                    <ShopLogo vendor={v} size={34} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{v.shopName}</span>
                      <span className={`block text-xs ${v.selling ? "text-ok" : "text-ink-soft"}`}>{v.selling ? "Ouvert" : "Fermé"}</span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="relative mt-10 overflow-hidden rounded-2xl bg-navy text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("campus")} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div className="relative max-w-xl p-6 sm:p-10">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">Tu vends quelque chose ?</h2>
            <p className="mt-2 text-white/80">Ouvre ta boutique gratuitement. Tout le campus te trouve.</p>
            <Link href="/vendeur" className="btn btn-madd mt-5">
              Ouvrir ma boutique
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [i]);
  const go = (d: number) => setI((x) => (x + d + SLIDES.length) % SLIDES.length);
  return (
    <div className="relative h-[300px] overflow-hidden sm:h-[420px] lg:h-[520px]">
      {SLIDES.map((sl, k) => (
        <div key={k} className={`absolute inset-0 transition-opacity duration-700 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo(sl.img)} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy/85 via-navy/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-page via-page/60 to-transparent" />
          <div className="absolute inset-x-0 top-8 mx-auto max-w-7xl px-5 sm:top-14 sm:px-8">
            <p className="text-sm font-semibold text-madd">{sl.kicker}</p>
            <p className="mt-1 max-w-md text-2xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">{sl.title}</p>
            <Link href={sl.href} tabIndex={k === i ? 0 : -1} className="btn btn-madd mt-4 hidden sm:inline-flex">
              {sl.cta}
            </Link>
          </div>
        </div>
      ))}
      <button onClick={() => go(-1)} aria-label="Précédent" className="absolute left-2 top-24 hidden h-16 w-10 place-items-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white sm:grid">
        <ChevronLeft size={32} />
      </button>
      <button onClick={() => go(1)} aria-label="Suivant" className="absolute right-2 top-24 hidden h-16 w-10 place-items-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white sm:grid">
        <ChevronRight size={32} />
      </button>
    </div>
  );
}

function Row({ title, href, items }: { title: string; href: string; items: Product[] }) {
  if (!items.length) return null;
  const list = items.filter((p, k) => items.findIndex((x) => x.id === p.id) === k).slice(0, 12);
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
        <Link href={href} className="shrink-0 text-sm font-semibold text-madd-dark hover:underline">
          Tout voir
        </Link>
      </div>
      <div className="no-scrollbar -mx-3 grid auto-cols-[46%] grid-flow-col gap-3 overflow-x-auto px-3 sm:mx-0 sm:auto-cols-[calc((100%-3.75rem)/6)] sm:px-0">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
