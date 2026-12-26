"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, categoryOf, discount, isLive } from "@/lib/catalog";
import { search } from "@/lib/search";
import { act, logged, useStore } from "@/lib/store";
import { Jaay } from "@/components/Jaay";
import { PAYS } from "@/components/Pay";
import { ProductCard } from "@/components/ProductCard";
import { mix } from "@/lib/vitrine";
import type { CategoryId, Pay, Product } from "@/lib/types";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Results />
    </Suspense>
  );
}

const SORTS = { populaire: "Les plus demandés", nouveau: "Les plus récents", prix: "Prix croissant", cher: "Prix décroissant", aime: "Les plus aimés" };
const STEP = 24;
type Set = (patch: Record<string, string | null>) => void;

function Results() {
  const params = useSearchParams();
  const router = useRouter();
  const s = useStore();
  const [sheet, setSheet] = useState(false);
  const q = params.get("q") ?? "";
  const f = {
    cat: params.get("cat") as CategoryId | null,
    dispo: params.get("dispo") === "1",
    apporte: params.get("apporte") === "1",
    promo: params.get("promo") === "1",
    min: Number(params.get("min")) || 0,
    max: Number(params.get("max")) || 0,
    paye: params.get("paye") as Pay | null,
    boutique: params.get("boutique"),
  };
  const sort = (params.get("tri") ?? "populaire") as keyof typeof SORTS;
  const [shown, setShown] = useState({ key: "", n: STEP });
  const key = params.toString();
  const n = shown.key === key ? shown.n : STEP;

  const vendor = new Map(s.vendors.map((v) => [v.id, v]));
  const live = (p: Product) => isLive(p, vendor.get(p.vendorId));
  const base = q ? search(s, q) : s.products;
  /** Tous les filtres, sauf celui qu'on est en train de compter. */
  const pass = (p: Product, skip?: "cat" | "boutique") => {
    const v = vendor.get(p.vendorId);
    return (
      (skip === "cat" || !f.cat || p.category === f.cat) &&
      (skip === "boutique" || !f.boutique || v?.slug === f.boutique) &&
      (!f.dispo || live(p)) &&
      (!f.apporte || !!v?.delivery) &&
      (!f.promo || discount(p) > 0) &&
      p.price >= f.min &&
      (!f.max || p.price <= f.max) &&
      (!f.paye || !!v?.pay?.includes(f.paye))
    );
  };
  let items = base.filter((p) => pass(p));
  // Sans recherche précise, les boutiques passent à tour de rôle : 60 produits ne cachent pas les autres.
  if (sort === "populaire" && !q) items = mix(items, s.vendors, s.at);
  const by: Record<string, (a: Product, b: Product) => number> = {
    prix: (a, b) => a.price - b.price,
    cher: (a, b) => b.price - a.price,
    nouveau: (a, b) => b.createdAt - a.createdAt,
    aime: (a, b) => (b.likes ?? 0) - (a.likes ?? 0),
  };
  items = [...items].sort((a, b) => Number(live(b)) - Number(live(a)) || (by[sort]?.(a, b) ?? 0));

  const set: Set = (patch) => {
    const u = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) if (v === null) u.delete(k);
    else u.set(k, v);
    router.replace(`/recherche?${u}`, { scroll: false });
  };
  const reset = () => router.replace(q ? `/recherche?q=${encodeURIComponent(q)}` : "/recherche", { scroll: false });

  const inCat = base.filter((p) => pass(p, "cat"));
  const cats = CATEGORIES.map((c) => ({ ...c, n: inCat.filter((p) => p.category === c.id).length })).filter((c) => c.n || c.id === f.cat);
  const inShop = base.filter((p) => pass(p, "boutique"));
  const shops = s.vendors.map((v) => ({ v, n: inShop.filter((p) => p.vendorId === v.id).length })).filter((x) => x.n || x.v.slug === f.boutique).sort((a, b) => b.n - a.n);
  const pays = PAYS.filter((x) => s.vendors.some((v) => v.pay?.includes(x.id)));

  const on = [
    f.cat && { text: categoryOf(f.cat).label, off: ["cat"] },
    f.boutique && { text: vendorName(s.vendors.find((v) => v.slug === f.boutique)?.shopName), off: ["boutique"] },
    f.dispo && { text: "Dispo maintenant", off: ["dispo"] },
    f.apporte && { text: "On me l'apporte", off: ["apporte"] },
    f.promo && { text: "En promo", off: ["promo"] },
    (f.min || f.max) && { text: f.min && f.max ? `${f.min} à ${f.max} F` : f.max ? `Moins de ${f.max} F` : `Plus de ${f.min} F`, off: ["min", "max"] },
    f.paye && { text: PAYS.find((x) => x.id === f.paye)?.label ?? "", off: ["paye"] },
  ].filter((x) => !!x);

  const filters = (
    <div className="grid gap-5 text-[15px]">
      <Group title="Catégorie">
        <Choice on={!f.cat} label="Toutes" n={inCat.length} pick={() => set({ cat: null })} />
        {cats.map((c) => (
          <Choice key={c.id} on={f.cat === c.id} label={c.label} n={c.n} pick={() => set({ cat: f.cat === c.id ? null : c.id })} />
        ))}
      </Group>
      <Group title="Prix (FCFA)">
        <PriceForm key={`${f.min}-${f.max}`} min={f.min} max={f.max} set={set} />
      </Group>
      <Group title="Pratique">
        <Check on={f.dispo} label="Dispo maintenant" pick={() => set({ dispo: f.dispo ? null : "1" })} />
        {(f.apporte || s.vendors.some((v) => v.delivery)) && <Check on={f.apporte} label="On me l'apporte" pick={() => set({ apporte: f.apporte ? null : "1" })} />}
        {(f.promo || s.products.some((p) => discount(p) > 0)) && <Check on={f.promo} label="En promo" pick={() => set({ promo: f.promo ? null : "1" })} />}
      </Group>
      {pays.length > 0 && (
        <Group title="Je paie par">
          {pays.map((x) => (
            <Check key={x.id} on={f.paye === x.id} label={x.label} pick={() => set({ paye: f.paye === x.id ? null : x.id })} />
          ))}
        </Group>
      )}
      {shops.length > 1 && (
        <Group title="Boutique">
          <div className="max-h-64 overflow-y-auto">
            {shops.map(({ v, n: k }) => (
              <Choice key={v.id} on={f.boutique === v.slug} label={v.shopName} n={k} pick={() => set({ boutique: f.boutique === v.slug ? null : v.slug })} />
            ))}
          </div>
        </Group>
      )}
    </div>
  );

  const title = q ? `« ${q} »` : f.cat ? categoryOf(f.cat).label : f.promo ? "Promos" : "Tout le catalogue";
  // Peu de réponses : on montre la suite du même rayon plutôt qu'une page vide.
  const near = q && items.length < 6 ? mix(s.products.filter((p) => live(p) && !items.includes(p) && (!items.length || items.some((x) => x.category === p.category))), s.vendors, s.at).slice(0, 8) : [];

  return (
    <div className="bg-page">
      <div className="wrap grid gap-5 pb-10 pt-5 lg:grid-cols-[16.5rem_1fr]">
        <aside aria-label="Filtres" className="panel hidden self-start p-5 lg:block">
          {filters}
        </aside>
        <div className="min-w-0">
          <div className="panel p-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-xl font-bold sm:text-2xl">
                {title} <span className="text-base font-normal tracking-normal text-ink-soft">{items.length ? `${items.length} résultat${items.length > 1 ? "s" : ""}` : ""}</span>
              </h1>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <button type="button" className="btn btn-ghost btn-sm flex-1 lg:!hidden" onClick={() => setSheet(true)}>
                  <SlidersHorizontal size={16} /> Filtrer{on.length ? ` (${on.length})` : ""}
                </button>
                <select aria-label="Trier par" className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-2.5 py-2 text-sm font-medium" value={sort} onChange={(e) => set({ tri: e.target.value === "populaire" ? null : e.target.value })}>
                  {Object.entries(SORTS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {on.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {on.map((x) => (
                  <button key={x.text} type="button" onClick={() => set(Object.fromEntries(x.off.map((k) => [k, null])))} aria-label={`Retirer le filtre ${x.text}`} className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1.5 text-sm font-medium text-white">
                    {x.text} <X size={14} />
                  </button>
                ))}
                <button type="button" onClick={reset} className="px-2 text-sm underline underline-offset-2">
                  Tout effacer
                </button>
              </div>
            )}
            <div className="mt-4">
              {items.length ? (
                <Grid items={items.slice(0, n)} />
              ) : on.length && base.length ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Jaay pose="cherche" className="w-36" />
                  <p className="mt-4 text-xl font-bold">Rien avec ces filtres.</p>
                  <button type="button" className="btn btn-madd mt-4" onClick={reset}>
                    Enlever les filtres
                  </button>
                </div>
              ) : q ? (
                <Wish key={q} text={q} />
              ) : (
                <Nothing cat={f.cat} />
              )}
              {items.length > n && (
                <button type="button" className="btn btn-ghost mx-auto mt-6 flex" onClick={() => setShown({ key, n: n + STEP })}>
                  Voir plus de produits
                </button>
              )}
            </div>
          </div>
          {near.length > 0 && (
            <section className="panel mt-5 p-3 sm:p-5">
              <h2 className="mb-4 text-xl font-bold">Ça peut te plaire aussi</h2>
              <Grid items={near} />
            </section>
          )}
        </div>
      </div>
      {sheet && (
        <Sheet close={() => setSheet(false)} n={items.length}>
          {filters}
        </Sheet>
      )}
    </div>
  );
}

const vendorName = (x?: string) => x ?? "Boutique";

function Grid({ items }: { items: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 xl:grid-cols-4 2xl:grid-cols-5">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line pb-5 last:border-0 last:pb-0">
      <h2 className="mb-2 font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Choice({ on, label, n, pick }: { on: boolean; label: string; n: number; pick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={pick} className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-page ${on ? "bg-madd-soft font-bold" : ""}`}>
      <span className="truncate">{label}</span>
      <span className="text-sm font-normal text-ink-soft">{n}</span>
    </button>
  );
}

function Check({ on, label, pick }: { on: boolean; label: string; pick: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 hover:bg-page">
      <input type="checkbox" className="h-[18px] w-[18px] accent-madd" checked={on} onChange={pick} />
      {label}
    </label>
  );
}

function PriceForm({ min, max, set }: { min: number; max: number; set: Set }) {
  const [a, setA] = useState(min ? String(min) : "");
  const [b, setB] = useState(max ? String(max) : "");
  const digits = (x: string) => x.replace(/\D/g, "").slice(0, 7);
  const input = "field min-w-0 !px-2.5 !py-1.5 text-sm";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // « 5000 à 1000 » : on remet dans l'ordre au lieu de ne rien trouver.
        const [x, y] = a && b && Number(a) > Number(b) ? [b, a] : [a, b];
        set({ min: Number(x) ? x : null, max: Number(y) ? y : null });
      }}
    >
      <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
        <input aria-label="Prix minimum" inputMode="numeric" placeholder="Min" className={input} value={a} onChange={(e) => setA(digits(e.target.value))} />
        <span>à</span>
        <input aria-label="Prix maximum" inputMode="numeric" placeholder="Max" className={input} value={b} onChange={(e) => setB(digits(e.target.value))} />
        <button type="submit" className="px-1.5 font-bold text-madd-dark">
          OK
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {[500, 1000, 2500, 5000].map((x) => (
          <button key={x} type="button" aria-pressed={max === x && !min} onClick={() => set({ min: null, max: max === x && !min ? null : String(x) })} className={`rounded-full border px-2.5 py-1 text-sm ${max === x && !min ? "border-madd bg-madd-soft font-bold" : "border-line hover:border-ink"}`}>
            {x.toLocaleString("fr-FR")} max
          </button>
        ))}
      </div>
    </form>
  );
}

/** Sur téléphone, les filtres montent du bas de l'écran. */
function Sheet({ close, n, children }: { close: () => void; n: number; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.body.style.overflow = "hidden";
    addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", key);
    };
  }, [close]);
  return (
    <div className="fixed inset-0 z-[70] flex flex-col justify-end bg-black/50 lg:hidden" onClick={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Filtrer" className="flex max-h-[85vh] flex-col rounded-t-2xl bg-paper text-ink">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <p className="text-lg font-bold">Filtrer</p>
          <button type="button" aria-label="Fermer" onClick={close} className="p-1">
            <X size={22} />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
        <div className="border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button type="button" className="btn btn-madd w-full" onClick={close}>
            {n ? `Voir ${n > 1 ? `les ${n} produits` : "le produit"}` : "Aucun produit"}
          </button>
        </div>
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
