"use client";

import Link from "next/link";
import { ImageOff, Star } from "lucide-react";
import { useState } from "react";
import { imageUrl } from "@/lib/backend";
import { discount, formatUntil, initials, isLive, timeLeft, inkOn, unitOf } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product, Vendor } from "@/lib/types";
import { LikeButton } from "./LikeButton";

/** Une vignette n'a pas besoin de la grande photo : trois fois moins lourd sur une connexion mobile. */
const small = (url: string, width: number) => url.replace(/(images\.pexels\.com.*)w=900/, `$1w=${width}`);

export function ProductImage({ src, alt = "", className = "", eager, big, tiny }: { src?: string | null; alt?: string; className?: string; eager?: boolean; big?: boolean; tiny?: boolean }) {
  // Photo effacée ou réseau coupé : une case propre, jamais l'icône cassée du navigateur.
  const [bad, setBad] = useState<string | null>(null);
  // La photo a pu échouer avant que la page ne s'anime : on regarde aussi à ce moment-là.
  const check = (el: HTMLImageElement | null) => {
    if (el?.complete && !el.naturalWidth && src) setBad(src);
  };
  return (
    <span className={`relative block overflow-hidden bg-page ${className}`}>
      {src && bad === src && (
        <span className="absolute inset-0 grid place-items-center text-ink-soft" role={alt ? "img" : undefined} aria-label={alt ? `${alt} (photo indisponible)` : undefined}>
          <ImageOff size={22} aria-hidden="true" />
        </span>
      )}
      {src && bad !== src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={check} src={big ? imageUrl(src) : small(imageUrl(src), tiny ? 360 : 400)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setBad(src)} className="zoom absolute inset-0 h-full w-full object-cover" />
      )}
    </span>
  );
}

/** Logos dessinés pour les boutiques d'essai ; sans logo, une boutique garde ses initiales. */
const SHOP_LOGOS = new Set(["madd-and-co", "chez-mame", "fatou-style", "tech-campus", "khady-cours", "cafe-touba-cheikh"]);

export function ShopLogo({ vendor, size = 40 }: { vendor: Pick<Vendor, "shopName" | "color"> & { slug?: string; logo?: string | null }; size?: number }) {
  if (vendor.logo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl(vendor.logo)} alt="" width={size} height={size} className="shrink-0 rounded-[10px] border border-line bg-white object-cover" style={{ width: size, height: size }} />;
  if (vendor.slug && SHOP_LOGOS.has(vendor.slug))
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/boutiques/${vendor.slug}.svg`} alt="" width={size} height={size} className="shrink-0 rounded-[10px]" style={{ width: size, height: size }} />;
  return (
    <span
      className="grid shrink-0 place-items-center rounded-[10px] font-bold"
      style={{ width: size, height: size, background: vendor.color, color: inkOn(vendor.color), fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(vendor.shopName)}
    </span>
  );
}

export function Price({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`whitespace-nowrap font-bold tracking-tight ${className}`}>
      {value.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")}
      <span className="ml-1 text-[0.62em] font-semibold">FCFA</span>
    </span>
  );
}

export function DiscountTag({ product }: { product: Product }) {
  const d = discount(product);
  return d ? <span className="rounded bg-madd px-1.5 py-0.5 text-xs font-bold text-navy">-{d} %</span> : null;
}

export function Rating({ vendor: v, className = "" }: { vendor: Vendor; className?: string }) {
  if (!v.ratings || v.rating === null) return null;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap ${className}`}>
      <Star size={13} className="fill-madd text-madd" aria-hidden="true" />
      {Number(v.rating).toLocaleString("fr-FR")} ({v.ratings})
    </span>
  );
}

/** Ce qui presse vraiment : le stock ou l'heure. Sinon rien. */
export function Hurry({ product: p, at }: { product: Product; at: number }) {
  if (p.stock !== null && p.stock <= 5) return <span className="font-semibold text-bad">Plus que {p.stock}</span>;
  if (!p.until) return null;
  const left = timeLeft(p.until, at);
  return left && !left.includes("h") ? (
    <span className="font-semibold text-bad">Encore {left}</span>
  ) : (
    <span className="text-ok">Jusqu&apos;à {formatUntil(p.until)}</span>
  );
}

export function ProductCard({ product: p, star }: { product: Product; star?: boolean }) {
  const s = useStore();
  const v = s.vendors.find((x) => x.id === p.vendorId);
  const live = isLive(p, v);
  return (
    <div className="relative min-w-0">
      <Link href={`/p/${p.id}`} className="group block">
        <span className="relative block">
          <ProductImage src={p.images[0]} alt={p.name} className={`aspect-square rounded-xl ${live ? "" : "opacity-45"}`} />
          <span className="absolute left-2 top-2 flex flex-wrap gap-1">
            {star && (
              <span className="inline-flex items-center gap-1 rounded bg-[#ffc21a] px-1.5 py-0.5 text-xs font-bold text-[#0f1a3c]">
                <Star size={12} className="fill-current" aria-hidden="true" />
                Produit phare
              </span>
            )}
            <DiscountTag product={p} />
          </span>
        </span>
        <span className="clamp-2 mt-2 text-[15px] leading-snug sm:text-base group-hover:underline">{p.name}</span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          {p.priceFrom && <span className="text-sm">Dès</span>}
          <Price value={p.price} className="text-xl leading-tight" />
          {unitOf(p.unit) && <span className="text-xs text-ink-soft">{unitOf(p.unit)}</span>}
          {discount(p) > 0 && <s className="text-xs text-ink-soft">{p.oldPrice!.toLocaleString("fr-FR")}</s>}
        </span>
        <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-ink-soft">
          {live ? <Hurry product={p} at={s.at} /> : <span>Pas dispo pour l&apos;instant</span>}
          {v && <Rating vendor={v} />}
        </span>
      </Link>
      <LikeButton product={p} />
    </div>
  );
}

export function ProductGrid({ items, star }: { items: Product[]; star?: string | null }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} star={p.id === star} />
      ))}
    </div>
  );
}
