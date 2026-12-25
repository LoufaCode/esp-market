"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CATEGORIES, discount, formatPrice, isLive } from "@/lib/catalog";
import { act, logged, search, useStore } from "@/lib/store";
import { Jaay } from "@/components/Jaay";
import { ProductGrid } from "@/components/ProductCard";
import { mix } from "@/lib/vitrine";
import type { CategoryId } from "@/lib/types";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Results />
    </Suspense>
  );
}

const SORTS = { populaire: "Populaires", prix: "Prix croissant", nouveau: "Nouveautés" };

function Results() {
  const params = useSearchParams();
  const router = useRouter();
  const s = useStore();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") as CategoryId | null;
  const onlyLive = params.get("dispo") === "1";
  const brought = params.get("apporte") === "1";
  const promo = params.get("promo") === "1";
  const max = Number(params.get("max")) || 0;
  const sort = (params.get("tri") ?? "populaire") as keyof typeof SORTS;

  const live = new Map(s.products.map((p) => [p.id, isLive(p, s.vendors.find((v) => v.id === p.vendorId))]));
  let items = q ? search(s, q) : s.products;
  if (cat) items = items.filter((p) => p.category === cat);
  if (onlyLive) items = items.filter((p) => live.get(p.id));
  if (brought) items = items.filter((p) => s.vendors.find((v) => v.id === p.vendorId)?.delivery);
  if (promo) items = items.filter((p) => discount(p) > 0);
  if (max) items = items.filter((p) => p.price <= max);
  // Sans recherche précise, les boutiques passent à tour de rôle ici aussi : 60 produits ne cachent pas les autres.
  const turns = sort === "populaire" && !q;
  if (turns) items = mix(items, s.vendors, s.at);
  items = [...items].sort(
    (a, b) =>
      Number(live.get(b.id)) - Number(live.get(a.id)) ||
      (sort === "prix" ? a.price - b.price : sort === "nouveau" ? b.createdAt - a.createdAt : turns ? 0 : b.orders - a.orders),
  );
  const title = q ? `« ${q} »` : cat ? CATEGORIES.find((c) => c.id === cat)?.label : onlyLive ? "Dispo maintenant" : brought ? "On te l'apporte" : promo ? "Promos" : max ? `À moins de ${formatPrice(max)}` : "Tout le catalogue";

  const set = (key: string, value: string | null) => {
    const u = new URLSearchParams(params.toString());
    if (value === null) u.delete(key);
    else u.set(key, value);
    router.replace(`/recherche?${u}`, { scroll: false });
  };

  return (
    <div className="wrap pt-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {title} <span className="text-base font-normal tracking-normal text-ink-soft">{items.length || ""}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-navy" checked={onlyLive} onChange={() => set("dispo", onlyLive ? null : "1")} />
            Dispo maintenant
          </label>
          {(brought || s.vendors.some((v) => v.delivery)) && (
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-navy" checked={brought} onChange={() => set("apporte", brought ? null : "1")} />
              On me l&apos;apporte
            </label>
          )}
          <select aria-label="Trier" className="rounded-lg border border-line bg-paper px-2 py-1.5" value={sort} onChange={(e) => set("tri", e.target.value)}>
            {Object.entries(SORTS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-5">
        {items.length ? <ProductGrid items={items} /> : q ? <Wish key={q} text={q} /> : <Nothing cat={cat} />}
      </div>
    </div>
  );
}

function Nothing({ cat }: { cat: CategoryId | null }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <Jaay pose="dodo" className="w-48" />
      <p className="mt-5 text-xl font-bold">{cat ? "Ce rayon attend son premier vendeur." : "Rien ici pour le moment."}</p>
      {cat ? (
        <>
          <p className="mt-1.5 text-ink-soft">Et si c&apos;était toi ?</p>
          <Link href="/vendeur" className="btn btn-madd mt-4">
            Vendre ici
          </Link>
        </>
      ) : (
        <Link href="/recherche" className="btn btn-madd mt-4">
          Voir tout le catalogue
        </Link>
      )}
    </div>
  );
}

/** Personne ne vend ça : la demande part chez les vendeurs. */
function Wish({ text }: { text: string }) {
  const [sent, setSent] = useState(false);
  return (
    <div className="flex flex-col items-center gap-8 py-10 sm:flex-row sm:justify-center">
      <Jaay pose={sent ? "bravo" : "cherche"} className="w-36 sm:w-44" />
      <div className="max-w-sm text-center sm:text-left">
        <p className="text-2xl font-bold">{sent ? "C'est noté." : "Personne ne vend ça pour l'instant."}</p>
        <p className="mt-2 text-ink-soft">{sent ? "Les vendeurs voient ta demande dans leur espace." : "Dis-le aux vendeurs de l'ESP, l'un d'eux s'y mettra peut-être."}</p>
        {!sent && (
          <button className="btn btn-madd mt-4" onClick={async () => (await logged()) && (await act("add_wish", { p_text: text.slice(0, 60) })) && setSent(true)}>
            Demander « {text.slice(0, 60)} »
          </button>
        )}
      </div>
    </div>
  );
}
