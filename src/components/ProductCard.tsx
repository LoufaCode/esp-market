"use client";

import Link from "next/link";
import { ImageOff } from "lucide-react";
import { discount, formatUntil, initials, isLive } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product, Vendor } from "@/lib/types";
import { Img } from "./Img";

export function ProductImage({
  product,
  className = "",
  src,
  hover,
  eager,
}: {
  product: Pick<Product, "image" | "name">;
  className?: string;
  src?: string;
  /** 2e photo, révélée au survol de la carte */
  hover?: string;
  eager?: boolean;
}) {
  const url = src ?? product.image;
  return (
    <div className={`skeleton relative overflow-hidden ${className}`}>
      {url ? (
        <>
          <Img src={url} alt={product.name} eager={eager} className="absolute inset-0 h-full w-full object-cover" />
          {hover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={hover}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:!opacity-100"
            />
          )}
        </>
      ) : (
        <ImageOff className="absolute inset-0 m-auto text-ink-soft/40" size={32} />
      )}
    </div>
  );
}

/** Logos dessinés pour les boutiques de démo ; une nouvelle boutique garde ses initiales. */
const SHOP_LOGOS = new Set(["madd-and-co", "chez-mame", "print-express", "fatou-style", "tech-campus", "khady-cours", "cafe-touba-cheikh"]);

export function ShopLogo({ vendor, size = 40 }: { vendor: Pick<Vendor, "shopName" | "color"> & { slug?: string }; size?: number }) {
  if (vendor.slug && SHOP_LOGOS.has(vendor.slug))
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/boutiques/${vendor.slug}.svg`}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-xl shadow-[0_2px_6px_rgb(15_26_60/0.15)]"
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl font-bold text-white"
      style={{ width: size, height: size, background: vendor.color, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(vendor.shopName)}
    </span>
  );
}

/** Prix : le montant en gros, « FCFA » en petit. */
export function Price({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`font-bold tracking-tight ${className}`}>
      {value.toLocaleString("fr-FR").replace(/ | /g, " ")}
      <span className="ml-1 text-[0.6em] font-semibold">FCFA</span>
    </span>
  );
}

export function DiscountTag({ product }: { product: Product }) {
  const d = discount(product);
  if (!d) return null;
  return <span className="rounded-md bg-bad px-1.5 py-0.5 text-xs font-bold text-white">-{d}%</span>;
}

/** Carte produit, façon boutique en ligne. */
export function ProductCard({ product }: { product: Product }) {
  const s = useStore();
  const vendor = s.vendors.find((v) => v.id === product.vendorId);
  const live = isLive(product, vendor);
  const old = product.oldPrice && product.oldPrice > product.price ? product.oldPrice : 0;

  return (
    <Link
      href={`/p/${product.id}`}
      className="lift group flex snap-start flex-col overflow-hidden rounded-[14px] bg-white shadow-[var(--shadow-card)]"
    >
      <div className="relative">
        <ProductImage
          product={product}
          hover={live ? product.gallery?.[0] : undefined}
          className={`zoom aspect-square ${live ? "" : "[&_img]:grayscale"}`}
        />
        <div className="absolute left-2 top-2">
          <DiscountTag product={product} />
        </div>
        {!live && (
          <span className="absolute inset-x-2 bottom-2 rounded-lg bg-white/90 py-1 text-center text-xs font-semibold text-ink-soft backdrop-blur">
            Bientôt de retour
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="clamp-2 text-sm leading-snug text-ink transition-colors group-hover:text-madd-dark">{product.name}</h3>
        <div className="mt-1.5 flex items-baseline gap-2">
          <Price value={product.price} className="text-lg" />
          {product.unit && <span className="text-xs text-ink-soft">{product.unit}</span>}
        </div>
        {old > 0 && <p className="text-xs text-ink-soft line-through">{old.toLocaleString("fr-FR")} FCFA</p>}
        <p className="mt-auto pt-2 text-xs">
          {!live ? (
            <span className="text-ink-soft">{vendor?.shopName}</span>
          ) : product.stock !== undefined && product.stock <= 5 ? (
            <span className="font-semibold text-bad">Plus que {product.stock}</span>
          ) : product.until ? (
            <span className="font-medium text-ok">Dispo jusqu&apos;à {formatUntil(product.until)}</span>
          ) : (
            <span className="text-ink-soft">{vendor?.shopName}</span>
          )}
        </p>
      </div>
    </Link>
  );
}
