"use client";

import { Jaay } from "@/components/Jaay";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CATEGORIES, formatPrice, formatUntil, isLive, waLink } from "@/lib/catalog";
import { actions, search, useStore } from "@/lib/store";
import { DiscountTag, Price, ProductImage } from "@/components/ProductCard";
import { WishBox } from "@/components/WishBox";
import { WhatsAppIcon } from "@/components/icons";
import type { CategoryId, Product, Vendor } from "@/lib/types";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-ink-soft">Chargement…</div>}>
      <Results />
    </Suspense>
  );
}

function Results() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") as CategoryId | null;
  const onlyLive = params.get("dispo") === "1";
  const max = Number(params.get("max")) || 0;
  const s = useStore();
  const vendorOf = (id: string) => s.vendors.find((v) => v.id === id);

  let items = q ? search(s, q) : s.products;
  if (cat) items = items.filter((p) => p.category === cat);
  if (onlyLive) items = items.filter((p) => isLive(p, vendorOf(p.vendorId)));
  if (max) items = items.filter((p) => p.price <= max);
  items = [...items].sort(
    (a, b) =>
      Number(isLive(b, vendorOf(b.vendorId))) - Number(isLive(a, vendorOf(a.vendorId))) || b.orders - a.orders,
  );
  const category = CATEGORIES.find((c) => c.id === cat);
  const title = q ? `Résultats pour « ${q} »` : category ? category.label : onlyLive ? "Disponible maintenant" : max ? `Moins de ${formatPrice(max)}` : "Tous les produits";

  const link = (patch: Record<string, string | null>) => {
    const u = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) u.delete(k);
      else u.set(k, v);
    }
    const str = u.toString();
    return `/recherche${str ? `?${str}` : ""}`;
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-3 px-2 py-3 sm:px-4 sm:py-4 md:grid-cols-[220px_1fr]">
      <aside className="box hidden h-fit p-4 text-sm md:block">
        <h2 className="mb-2 font-semibold uppercase text-ink-soft">Catégorie</h2>
        <ul className="space-y-1.5">
          <li>
            <Link href={link({ cat: null })} className={!cat ? "font-semibold text-madd-dark" : "hover:text-madd-dark"}>
              Toutes
            </Link>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <Link href={link({ cat: c.id })} className={cat === c.id ? "font-semibold text-madd-dark" : "hover:text-madd-dark"}>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
        <hr className="my-4 border-line" />
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={onlyLive}
            onChange={() => (location.href = link({ dispo: onlyLive ? null : "1" }))}
            className="h-4 w-4 accent-madd"
          />
          Disponible maintenant
        </label>
      </aside>

      <section className="box min-w-0">
        <div className="border-b border-line px-4 py-3">
          <h1 className="text-lg font-semibold">{title}</h1>
          <p className="text-sm text-ink-soft">{items.length} produit{items.length > 1 ? "s" : ""}</p>
          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 md:hidden">
            <Pill href={link({ dispo: onlyLive ? null : "1" })} on={onlyLive}>
              Disponible
            </Pill>
            {CATEGORIES.map((c) => (
              <Pill key={c.id} href={link({ cat: cat === c.id ? null : c.id })} on={cat === c.id}>
                {c.label}
              </Pill>
            ))}
          </div>
        </div>

        {items.length > 0 ? (
          <ul className="divide-y divide-line">
            {items.map((p) => (
              <ResultRow key={p.id} product={p} vendor={vendorOf(p.vendorId)!} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:items-center sm:p-10 sm:text-left">
            <Jaay pose="cherche" className="rise w-32 shrink-0 sm:w-40" alt="Jaay cherche à la loupe" />
            <div className="rise min-w-0 flex-1" style={{ "--i": 1 } as React.CSSProperties}>
              <p className="text-xl font-bold">Personne ne vend ça pour l&apos;instant.</p>
              <p className="mt-1 text-sm text-ink-soft">Dis-le aux vendeurs du campus :</p>
              <div className="mx-auto mt-4 max-w-lg sm:mx-0">
                <WishBox key={q} initial={q} />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ResultRow({ product: p, vendor: v }: { product: Product; vendor: Vendor }) {
  const live = isLive(p, v);
  return (
    <li className="flex gap-4 p-3 sm:p-4">
      <Link href={`/p/${p.id}`} className="shrink-0">
        <ProductImage product={p} className={`h-28 w-28 rounded-lg sm:h-44 sm:w-44 ${live ? "" : "opacity-50 grayscale"}`} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link href={`/p/${p.id}`} className="text-base leading-snug hover:text-madd-dark sm:text-lg">
          {p.name}
        </Link>
        <Link href={`/v/${v.slug}`} className="text-sm text-ink-soft hover:underline">
          {v.shopName}
        </Link>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <Price value={p.price} className="text-xl" />
          {p.unit && <span className="text-sm text-ink-soft">{p.unit}</span>}
          {p.oldPrice && p.oldPrice > p.price && (
            <span className="text-sm text-ink-soft line-through">{formatPrice(p.oldPrice)}</span>
          )}
          <DiscountTag product={p} />
        </p>
        <p className="mt-1 text-sm">
          {live ? (
            <>
              <span className="text-ok">En stock</span>
              {p.until && <span className="text-ink-soft"> · jusqu&apos;à {formatUntil(p.until)}</span>}
              {p.stock !== undefined && p.stock <= 5 && <span className="text-bad"> · plus que {p.stock}</span>}
            </>
          ) : (
            <span className="text-ink-soft">Indisponible pour le moment</span>
          )}
        </p>
        {p.orders >= 10 && <p className="text-sm text-ink-soft">{p.orders} commandes cette semaine</p>}
        <div className="mt-auto pt-3">
          {live ? (
            <a
              href={waLink(v, p)}
              target="_blank"
              rel="noreferrer"
              onClick={() => actions.ordered(p.id)}
              className="btn btn-wa px-5 py-2.5"
            >
              <WhatsAppIcon size={18} /> Commander
            </a>
          ) : (
            <AlertButton id={p.id} />
          )}
        </div>
      </div>
    </li>
  );
}

function AlertButton({ id }: { id: string }) {
  const s = useStore();
  const on = s.alerts.includes(id);
  return (
    <button onClick={() => actions.toggleAlert(id)} className="btn btn-ghost px-5 py-2.5">
      {on ? "Alerte activée" : "Me prévenir"}
    </button>
  );
}

function Pill({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded border px-3 py-1 text-sm ${on ? "border-madd bg-madd-soft text-madd-dark" : "border-line"}`}
    >
      {children}
    </Link>
  );
}
