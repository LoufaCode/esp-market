import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, formatPrice, isCategory, isLive, lowStock, waLink } from "@/lib/catalog";
import { getMyFollowsAndAlerts, getVendorsByIds, getViewer, searchProducts, type SearchParams } from "@/lib/data";
import { formatUntil  } from "@/lib/time";
import { requestNow } from "@/lib/server/now";
import type { Product, Vendor } from "@/lib/types";
import { DiscountTag, Price, ProductImage } from "@/components/ProductCard";
import { WishBox } from "@/components/WishBox";
import { AlertButton } from "@/components/AlertButton";
import { ContactLink } from "@/components/Track";
import { WhatsAppIcon } from "@/components/icons";
import { Jaay } from "@/components/Jaay";

export const metadata: Metadata = { title: "Rechercher", description: "Tous les produits et services des étudiants de l'ESP." };

const SORTS = { pertinence: "Pertinence", prix_asc: "Prix croissant", prix_desc: "Prix décroissant", recent: "Plus récents" } as const;

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function parse(sp: Raw): SearchParams & { badCat: boolean } {
  const cat = one(sp.cat);
  const sort = one(sp.tri);
  const max = Number(one(sp.max));
  const page = Number(one(sp.page));
  return {
    q: one(sp.q).trim().slice(0, 80),
    cat: isCategory(cat) ? cat : null,
    badCat: Boolean(cat) && !isCategory(cat),
    onlyLive: one(sp.dispo) === "1",
    maxPrice: Number.isFinite(max) && max > 0 ? Math.min(Math.round(max), 1_000_000) : null,
    sort: sort in SORTS ? (sort as SearchParams["sort"]) : "pertinence",
    page: Number.isInteger(page) && page > 1 ? Math.min(page, 50) : 1,
  };
}

export default function SearchPage({ searchParams }: PageProps<"/recherche">) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/recherche">["searchParams"] }) {
  const p = parse(await searchParams);
  const [{ products, hasMore }, viewer] = await Promise.all([searchProducts(p), getViewer()]);
  const [vendors, { alerts }] = await Promise.all([getVendorsByIds(products.map((x) => x.vendorId)), getMyFollowsAndAlerts(viewer)]);
  const now = await requestNow();
  const category = CATEGORIES.find((c) => c.id === p.cat);
  const title = p.q ? `Résultats pour « ${p.q} »` : category ? category.label : p.onlyLive ? "Disponible maintenant" : p.maxPrice ? `Moins de ${formatPrice(p.maxPrice)}` : "Tous les produits";
  const href = (patch: Record<string, string | null>) => {
    const u = new URLSearchParams();
    const cur: Record<string, string | null> = { q: p.q || null, cat: p.cat, dispo: p.onlyLive ? "1" : null, max: p.maxPrice ? String(p.maxPrice) : null, tri: p.sort === "pertinence" ? null : p.sort, page: null };
    for (const [k, v] of Object.entries({ ...cur, ...patch })) if (v) u.set(k, v);
    const s = u.toString();
    return `/recherche${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-3 px-2 py-3 sm:px-4 sm:py-4 md:grid-cols-[230px_1fr]">
      {/* Filtres : un simple formulaire GET, utilisable même sans JavaScript */}
      <form action="/recherche" className="box grid h-fit gap-3 p-4 text-sm">
        <h2 className="font-semibold">Filtrer</h2>
        {p.q && <input type="hidden" name="q" value={p.q} />}
        <div className="grid gap-1">
          <label htmlFor="f-cat" className="text-ink-soft">
            Catégorie
          </label>
          <select id="f-cat" name="cat" defaultValue={p.cat ?? ""} className="field">
            <option value="">Toutes</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <label htmlFor="f-max" className="text-ink-soft">
            Prix maximum (FCFA)
          </label>
          <input id="f-max" name="max" inputMode="numeric" pattern="[0-9]*" defaultValue={p.maxPrice ?? ""} className="field" placeholder="ex. 1000" />
        </div>
        <div className="grid gap-1">
          <label htmlFor="f-tri" className="text-ink-soft">
            Trier par
          </label>
          <select id="f-tri" name="tri" defaultValue={p.sort} className="field">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" name="dispo" value="1" defaultChecked={p.onlyLive} className="h-5 w-5 accent-[var(--color-madd-strong)]" />
          Disponible maintenant
        </label>
        <button className="btn btn-navy">Appliquer</button>
      </form>

      <section className="box min-w-0" aria-labelledby="titre-resultats">
        <div className="border-b border-line px-4 py-3">
          <h1 id="titre-resultats" className="text-lg font-semibold">
            {title}
          </h1>
          <p className="text-sm text-ink-soft" role="status">
            {products.length}
            {hasMore ? "+" : ""} produit{products.length > 1 ? "s" : ""}
            {p.page > 1 ? ` · page ${p.page}` : ""}
          </p>
          {p.badCat && <p className="mt-1 text-sm text-bad">Cette catégorie n&apos;existe pas : on affiche tous les produits.</p>}
        </div>

        {products.length > 0 ? (
          <>
            <ul className="divide-y divide-line">
              {products.map((x) => {
                const v = vendors.get(x.vendorId);
                return v ? <ResultRow key={x.id} product={x} vendor={v} now={now} alerted={alerts.has(x.id)} /> : null;
              })}
            </ul>
            <nav aria-label="Pagination" className="flex justify-between gap-2 border-t border-line p-3">
              {p.page > 1 ? (
                <Link className="btn btn-ghost" href={href({ page: p.page - 1 > 1 ? String(p.page - 1) : null })}>
                  Page précédente
                </Link>
              ) : (
                <span />
              )}
              {hasMore && (
                <Link className="btn btn-ghost" href={href({ page: String(p.page + 1) })}>
                  Page suivante
                </Link>
              )}
            </nav>
          </>
        ) : (
          <div className="flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:p-10 sm:text-left">
            <Jaay pose="cherche" className="w-32 shrink-0 sm:w-40" alt="" />
            <div className="min-w-0 flex-1">
              <p className="text-xl font-bold">Personne ne vend ça pour l&apos;instant.</p>
              <p className="mt-1 text-sm text-ink-soft">Dis-le aux vendeurs du campus, ils voient ce que tout le monde cherche :</p>
              <div className="mx-auto mt-4 max-w-lg sm:mx-0">
                <WishBox key={p.q} initial={p.q} />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ResultRow({ product: p, vendor: v, now, alerted }: { product: Product; vendor: Vendor; now: number; alerted: boolean }) {
  const live = isLive(p, v, now);
  return (
    <li className="flex gap-4 p-3 sm:p-4">
      <Link href={`/p/${p.id}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
        <ProductImage path={p.imagePath} name="" dim={!live} sizes="176px" className="h-28 w-28 rounded-lg sm:h-44 sm:w-44" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-base font-normal leading-snug sm:text-lg">
          <Link href={`/p/${p.id}`} className="inline-block min-h-6 py-0.5 hover:text-madd-dark">
            {p.name}
          </Link>
        </h2>
        <Link href={`/v/${v.slug}`} className="inline-flex min-h-6 w-fit items-center text-sm text-ink-soft hover:underline">
          {v.shopName}
          {v.isDemo ? " (démo)" : ""}
        </Link>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <Price value={p.price} className="text-xl" />
          {p.unit && <span className="text-sm text-ink-soft">{p.unit}</span>}
          {p.oldPrice && p.oldPrice > p.price && <s className="text-sm text-ink-soft">{formatPrice(p.oldPrice)}</s>}
          <DiscountTag product={p} />
        </p>
        <p className="mt-1 text-sm">
          {live ? (
            <>
              <span className="text-ok">Disponible</span>
              {p.until && <span className="text-ink-soft"> · jusqu&apos;à {formatUntil(p.until)}</span>}
              {lowStock(p) && <span className="text-bad"> · plus que {p.stock}</span>}
            </>
          ) : (
            <span className="text-ink-soft">Indisponible pour le moment</span>
          )}
        </p>
        <div className="mt-auto pt-3">
          {live ? (
            <ContactLink product={p.id} href={waLink(v, p)} className="btn btn-wa px-5 py-2.5">
              <WhatsAppIcon size={18} /> Contacter
            </ContactLink>
          ) : (
            <AlertButton productId={p.id} active={alerted} className="px-5 py-2.5" />
          )}
        </div>
      </div>
    </li>
  );
}

function SearchSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4" aria-busy="true">
      <span className="sr-only">Chargement des résultats…</span>
      <div className="skeleton h-8 w-2/3 rounded-lg" />
      <div className="skeleton mt-4 h-12 rounded-xl" />
      <div className="mt-4 grid gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-36 rounded-2xl sm:h-52" />
        ))}
      </div>
    </div>
  );
}
