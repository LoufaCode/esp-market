import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Vendor } from "@/lib/types";
import { ShopLogo } from "./ProductCard";

/**
 * En-tête de l'accueil : le slogan, Jaay qui sort de la carte bleu nuit, et deux chiffres réels
 * (produits commandables maintenant, boutiques ouvertes). Plus compact sur téléphone pour montrer
 * les produits dès le premier écran.
 */
export function HomeHero({ liveCount, open }: { liveCount: number; open: Vendor[] }) {
  return (
    <section className="relative overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#fff4ea_0%,var(--color-page)_70%)]">
      <div className="relative mx-auto max-w-7xl px-3 pt-4 sm:px-4 sm:pt-6">
        <h1 className="relative z-0 text-center font-bold leading-[0.95] tracking-[-0.04em] text-navy">
          <span className="block whitespace-nowrap text-[9vw] sm:text-[min(6.6vw,5.5rem)]">Tout le campus</span>
          <span className="flex justify-center gap-x-[0.25em] whitespace-nowrap text-[9vw] sm:grid sm:grid-cols-[1fr_min(12vw,150px)_1fr] sm:gap-x-0 sm:text-[min(6.6vw,5.5rem)]">
            <span className="sm:text-right">dans une</span>
            <span className="hidden sm:block" />
            <span className="text-madd-dark sm:text-left">poche.</span>
          </span>
        </h1>

        <div className="relative z-10 mt-3 grid items-end sm:-mt-20 md:-mt-[110px] md:grid-cols-[1fr_1.15fr_1fr]">
          <Stat className="hidden rounded-l-[28px] bg-madd-soft md:flex" value={liveCount} label="produits à commander en ce moment">
            <span className="flex -space-x-2">
              {open.slice(0, 3).map((v) => (
                <span key={v.id} className="rounded-xl ring-2 ring-madd-soft">
                  <ShopLogo vendor={v} size={30} />
                </span>
              ))}
            </span>
          </Stat>

          <div className="relative">
            <div className="pointer-events-none relative z-0 mx-auto -mb-[3px] hidden w-[36%] max-w-[215px] sm:block md:w-[56%]">
              <div className="jaay-in">
                <Image
                  src="/mascotte/hero.webp"
                  alt="Jaay, le kangourou d'ESP Market, la poche pleine de produits du campus"
                  width={423}
                  height={778}
                  priority
                  sizes="215px"
                  className="w-full drop-shadow-[0_20px_30px_rgb(15_26_60/0.18)]"
                />
              </div>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-3 rounded-[22px] bg-navy px-4 py-4 text-white sm:flex-nowrap sm:flex-col sm:justify-center sm:rounded-t-[28px] sm:rounded-b-none sm:px-5 sm:pb-6 sm:pt-5 sm:text-center md:min-h-[150px] md:rounded-t-none md:pb-5">
              <Image src="/mascotte/telephone.webp" alt="" width={372} height={889} sizes="48px" className="w-12 shrink-0 sm:hidden" />
              <div className="min-w-0 flex-1 sm:flex-none">
                <p className="text-base font-semibold leading-tight sm:text-2xl">
                  Contacte sur WhatsApp,
                  <br />
                  paie en main propre.
                </p>
                <p className="mt-1 text-xs text-white/75 sm:hidden">
                  {liveCount} produit{liveCount > 1 ? "s" : ""} dispo · {open.length} boutique{open.length > 1 ? "s" : ""} ouverte{open.length > 1 ? "s" : ""}
                </p>
              </div>
              <Link
                href="/recherche?dispo=1"
                className="group inline-flex w-full shrink-0 items-center justify-between gap-2 rounded-full bg-madd-strong py-1.5 pl-4 pr-1.5 text-sm font-semibold sm:w-auto sm:justify-start text-white hover:bg-madd-dark sm:mt-5 sm:gap-3 sm:pl-6 sm:text-base"
              >
                Voir ce qui est dispo
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-madd-dark sm:h-10 sm:w-10" aria-hidden="true">
                  <ArrowRight size={18} />
                </span>
              </Link>
            </div>
          </div>

          <Stat className="hidden rounded-r-[28px] bg-[#e8eefc] md:flex" value={open.length} label="boutiques ouvertes aujourd'hui">
            <span className="text-sm font-semibold text-navy-2">Paiement à la remise</span>
          </Stat>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label, children, className = "" }: { value: number; label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-h-[150px] flex-col items-center justify-center gap-2 px-3 py-6 text-center ${className}`}>
      <div className="flex items-center gap-3">
        <span className="text-5xl font-bold tracking-tight text-navy tabular-nums">{value.toLocaleString("fr-FR")}</span>
        {children}
      </div>
      <p className="max-w-[15rem] text-ink-soft">{label}</p>
    </div>
  );
}
