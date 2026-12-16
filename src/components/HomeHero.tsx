"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { formatUntil, isLive } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { CountUp } from "./CountUp";
import { Img } from "./Img";
import { ShopLogo } from "./ProductCard";

/**
 * En-tête de l'accueil : gros titre, Jaay (la mascotte) qui dépasse de la carte bleu nuit,
 * deux produits mis en avant en haut, deux chiffres réels en bas.
 */
export function HomeHero() {
  const s = useStore();
  const vendorOf = (id: string) => s.vendors.find((v) => v.id === id);
  const live = s.products.filter((p) => isLive(p, vendorOf(p.vendorId)));
  const open = s.vendors.filter((v) => v.selling);
  const orders = s.products.reduce((n, p) => n + p.orders, 0);
  const deal = [...live].filter((p) => p.oldPrice && p.oldPrice > p.price).sort((a, b) => b.orders - a.orders)[0] ?? live[0];
  const fresh = live.find((p) => p.until && p.id !== deal?.id) ?? live[1];

  return (
    <section className="relative overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#fff4ea_0%,var(--color-page)_70%)]">
      <div className="relative mx-auto max-w-7xl px-3 pt-6 sm:px-4 sm:pt-6">
        {/* Gros titre, derrière Jaay */}
        <h1 className="relative z-0 text-center font-bold leading-[0.92] tracking-[-0.045em] text-navy">
          <span className="rise block whitespace-nowrap text-[11vw] sm:text-[min(6.6vw,5.5rem)]" style={{ "--i": 0 } as React.CSSProperties}>
            Tout le campus
          </span>
          {/* Un espace au milieu : la tête de Jaay vient s'y glisser */}
          <span
            className="rise flex justify-center gap-x-[0.25em] whitespace-nowrap text-[11vw] sm:grid sm:gap-x-0 sm:grid-cols-[1fr_min(12vw,150px)_1fr] sm:text-[min(6.6vw,5.5rem)]"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            <span className="sm:text-right">dans une</span>
            <span className="hidden sm:block" />
            <span className="text-madd sm:text-left">poche.</span>
          </span>
        </h1>

        {/* Deux produits mis en avant (ordinateur) */}
        {deal && (
          <Link
            href={`/p/${deal.id}`}
            className="hero-float group absolute left-10 top-[205px] z-20 hidden w-44 xl:block 2xl:left-4"
            style={{ "--i": 3, "--float-delay": "0s" } as React.CSSProperties}
          >
            <span className="zoom skeleton relative block aspect-square overflow-hidden rounded-2xl shadow-[var(--shadow-lift)]">
              <Img src={deal.image ?? ""} alt={deal.name} className="h-full w-full object-cover" />
              <span className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-navy text-white transition-transform duration-500 group-hover:rotate-45">
                <ArrowUpRight size={18} />
              </span>
            </span>
            <span className="mt-2 block text-center text-sm font-medium text-ink-soft">{deal.name}</span>
            <span className="block text-center text-2xl font-bold tracking-tight text-navy">
              {deal.price.toLocaleString("fr-FR")} <span className="text-sm">FCFA</span>
            </span>
          </Link>
        )}
        {fresh && (
          <Link
            href={`/p/${fresh.id}`}
            className="hero-float group absolute right-10 top-[190px] z-20 hidden w-44 overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-lift)] xl:block 2xl:right-4"
            style={{ "--i": 4, "--float-delay": "-2.5s" } as React.CSSProperties}
          >
            <span className="zoom skeleton relative block aspect-[4/3] overflow-hidden">
              <Img src={fresh.image ?? ""} alt={fresh.name} className="h-full w-full object-cover" />
            </span>
            <span className="block p-3 text-center">
              <span className="flex items-center justify-center gap-1.5 text-xs font-semibold text-ok">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
                </span>
                {fresh.until ? `Dispo jusqu'à ${formatUntil(fresh.until)}` : "Dispo maintenant"}
              </span>
              <span className="mt-1 block text-sm font-semibold leading-tight text-ink">{fresh.name}</span>
            </span>
          </Link>
        )}

        {/* Bas : chiffres + carte centrale avec Jaay */}
        <div className="relative z-10 mt-1 grid grid-cols-2 items-end sm:-mt-20 md:-mt-[110px] md:grid-cols-[1fr_1.15fr_1fr]">
          <Stat
            className="order-2 rounded-bl-2xl bg-madd-soft md:order-1 md:rounded-bl-[28px] md:rounded-tl-[28px]"
            value={live.length}
            label="produits à commander en ce moment"
            extra={
              <span className="flex -space-x-2">
                {open.slice(0, 3).map((v) => (
                  <span key={v.id} className="rounded-xl ring-2 ring-madd-soft">
                    <ShopLogo vendor={v} size={30} />
                  </span>
                ))}
              </span>
            }
          />

          {/* Jaay sort de derrière la carte bleu nuit */}
          <div className="relative order-1 col-span-2 md:order-2 md:col-span-1">
            <div className="pointer-events-none relative z-0 mx-auto -mb-[3px] w-[50%] max-w-[215px] sm:w-[36%] md:w-[56%]">
              <div className="jaay-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/mascotte/hero.webp"
                  alt="Jaay, le kangourou d'ESP Market, la poche pleine de produits du campus"
                  width={423}
                  height={778}
                  className="jaay-breathe w-full drop-shadow-[0_20px_30px_rgb(15_26_60/0.18)]"
                />
              </div>
            </div>
            <div className="relative z-10 flex flex-col items-center justify-center rounded-t-[28px] bg-navy px-5 pb-6 pt-5 text-center text-white md:min-h-[150px] md:rounded-t-none md:pb-5">
              <p className="text-xl font-semibold leading-tight sm:text-2xl">
                Commande sur WhatsApp,
                <br />
                paie en main propre.
              </p>
              <Link
                href="/recherche?dispo=1"
                className="group mt-5 inline-flex items-center gap-3 rounded-full bg-madd py-1.5 pl-6 pr-1.5 font-semibold text-white shadow-[0_10px_24px_-8px_rgb(255_107_26/0.8)] transition duration-300 hover:-translate-y-0.5 hover:bg-madd-dark"
              >
                Voir ce qui est dispo
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-madd transition-transform duration-500 group-hover:-rotate-45">
                  <ArrowRight size={18} />
                </span>
              </Link>
            </div>
          </div>

          <Stat
            className="order-3 rounded-br-2xl bg-[#e8eefc] md:rounded-br-[28px] md:rounded-tr-[28px]"
            value={orders}
            label="commandes passées cette semaine"
            extra={<span className="text-sm font-semibold text-navy-2">{open.length} boutiques ouvertes</span>}
          />
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label, extra, className = "" }: { value: number; label: string; extra: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 px-3 py-5 text-center sm:py-6 md:min-h-[150px] ${className}`}>
      <div className="flex items-center gap-3">
        <span className="text-4xl font-bold tracking-tight text-navy tabular-nums sm:text-5xl">
          <CountUp value={value} />
        </span>
        <span className="hidden sm:block">{extra}</span>
      </div>
      <p className="max-w-[15rem] text-sm text-ink-soft sm:text-base">{label}</p>
    </div>
  );
}
