import Link from "next/link";
import { ImageOff } from "lucide-react";
import { discount, formatPrice, initials, isLive, lowStock, readableOn } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { formatUntil } from "@/lib/time";
import type { Product, Vendor } from "@/lib/types";
import { Photo } from "./Photo";

export function ProductImage({
  path,
  name,
  className = "",
  sizes,
  priority,
  dim = false,
}: {
  path: string | null;
  name: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  dim?: boolean;
}) {
  const url = imageUrl(path);
  return (
    <div className={`relative overflow-hidden bg-[#eceef3] ${className}`}>
      {url ? (
        <Photo src={url} alt={name} sizes={sizes} priority={priority} className={`object-cover ${dim ? "opacity-60 grayscale" : ""}`} />
      ) : (
        <ImageOff className="absolute inset-0 m-auto text-ink-soft/40" size={32} aria-hidden="true" />
      )}
    </div>
  );
}

export function ShopLogo({ vendor, size = 40 }: { vendor: Pick<Vendor, "shopName" | "color"> & { logo?: string | null }; size?: number }) {
  if (vendor.logo)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- petit SVG local
      <img src={vendor.logo} alt="" width={size} height={size} className="shrink-0 rounded-xl shadow-[0_2px_6px_rgb(15_26_60/0.15)]" style={{ width: size, height: size }} />
    );
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl font-bold"
      style={{ width: size, height: size, background: vendor.color, color: readableOn(vendor.color), fontSize: size * 0.36 }}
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
      {value.toLocaleString("fr-FR").replace(/[\u00a0\u202f]/g, " ")}
      <span className="ml-1 text-[0.6em] font-semibold">FCFA</span>
    </span>
  );
}

export function DiscountTag({ product }: { product: Pick<Product, "price" | "oldPrice"> }) {
  const d = discount(product);
  if (!d) return null;
  return <span className="rounded-md bg-bad px-1.5 py-0.5 text-xs font-bold text-white">-{d}%</span>;
}

/** Carte produit. Composant serveur : l'état « disponible » est calculé à l'heure de la requête. */
export function ProductCard({ product, vendor, now }: { product: Product; vendor?: Vendor; now: number }) {
  const live = isLive(product, vendor, now);
  return (
    <Link href={`/p/${product.id}`} className="lift group flex snap-start flex-col overflow-hidden rounded-[14px] bg-white shadow-[var(--shadow-card)]">
      <div className="relative">
        <ProductImage path={product.imagePath} name={product.name} dim={!live} className="zoom aspect-square" />
        <div className="absolute left-2 top-2">
          <DiscountTag product={product} />
        </div>
        {!live && (
          <span className="absolute inset-x-2 bottom-2 rounded-lg bg-white/95 py-1 text-center text-xs font-semibold text-ink">Indisponible</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="clamp-2 text-sm leading-snug text-ink group-hover:text-madd-dark">{product.name}</h3>
        <div className="mt-1.5 flex items-baseline gap-2">
          <Price value={product.price} className="text-lg" />
          {product.unit && <span className="text-xs text-ink-soft">{product.unit}</span>}
        </div>
        {product.oldPrice && product.oldPrice > product.price && (
          <p className="text-xs text-ink-soft">
            <span className="sr-only">Ancien prix : </span>
            <s>{formatPrice(product.oldPrice)}</s>
          </p>
        )}
        <p className="mt-auto pt-2 text-xs">
          {live && lowStock(product) ? (
            <span className="font-semibold text-bad">Plus que {product.stock}</span>
          ) : live && product.until ? (
            <span className="font-medium text-ok">Dispo jusqu&apos;à {formatUntil(product.until)}</span>
          ) : (
            <span className="text-ink-soft">{vendor?.shopName}</span>
          )}
        </p>
      </div>
    </Link>
  );
}
