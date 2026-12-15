"use client";

import Link from "next/link";
import { ImageOff } from "lucide-react";
import { discount, formatUntil, initials, isLive } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product, Vendor } from "@/lib/types";

export function ProductImage({ product, className = "", src }: { product: Pick<Product, "image" | "name">; className?: string; src?: string }) {
  const url = src ?? product.image;
  return (
    <div className={`relative overflow-hidden bg-[#f4f5f8] ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={product.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <ImageOff className="absolute inset-0 m-auto text-ink-soft/40" size={32} />
      )}
    </div>
  );
}

export function ShopLogo({ vendor, size = 40 }: { vendor: Pick<Vendor, "shopName" | "color">; size?: number }) {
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
      className="group flex flex-col overflow-hidden rounded-xl bg-white transition hover:shadow-[0_8px_28px_rgb(15_26_60/0.12)]"
    >
      <div className="relative">
        <ProductImage
          product={product}
          className={`aspect-square [&_img]:transition [&_img]:duration-500 group-hover:[&_img]:scale-105 ${live ? "" : "[&_img]:grayscale"}`}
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
        <h3 className="clamp-2 text-sm leading-snug text-ink">{product.name}</h3>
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
