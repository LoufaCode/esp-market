"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CATEGORIES, categoryOf, discount, formatPrice, isLive, orderLines } from "@/lib/catalog";
import { actions, useStore, type State } from "@/lib/store";
import { Carousel } from "@/components/Carousel";
import { HomeHero } from "@/components/HomeHero";
import { Jaay } from "@/components/Jaay";
import { CarRoad, GiftShelf } from "@/components/Noel";
import { Goods, Handover } from "@/components/Marque";
import { ProductImage, Rating, ShopLogo } from "@/components/ProductCard";
import { Rayons } from "@/components/Rayons";
import { Shelf, TONES } from "@/components/Shelf";
import { WishBox } from "@/components/Wish";
import { isNoel } from "@/lib/saison";
import type { CategoryId, Product, Vendor } from "@/lib/types";
import { atMost, fair, fold, mix, once } from "@/lib/vitrine";

/** En dessous, une rangée « promos » ou « bientôt fini » viderait les rayons : elle attend que le marché grandisse. */
const ROWS_FROM = 24;
/** Un rayon qui a moins de produits que ça rejoint « Un peu de tout ». */
const SHELF_FROM = 3;

export default function Home() {
  const s = useStore();
  const [picked, setPicked] = useState<CategoryId | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const vendorOf = (id: string) => s.vendors.find((v) => v.id === id);
  const live = once(s.products.filter((p) => isLive(p, vendorOf(p.vendorId))));
  const noel = isNoel(s.at);
  const open = s.vendors.filter((v) => v.selling && live.some((p) => p.vendorId === v.id));

  // Un produit n'apparaît qu'une fois sur la page : la première rangée qui le veut le garde.
  const shown = new Set<string>();
  const take = (items: Product[], max: number, min: number) => {
    const left = atMost(items.filter((p) => !shown.has(p.id))).slice(0, max);
    if (live.length < ROWS_FROM || left.length < min) return [];
    left.forEach((p) => shown.add(p.id));
    return left;
  };
  const soon = mix(live.filter((p) => p.until || (p.stock !== null && p.stock <= 5)), s.vendors, s.at);
  const hurry = take(soon, 10, 4);
  // Pas du plus gros pourcentage au plus petit : un ancien prix inventé suffirait à passer devant.
  const promos = take(mix(live.filter((p) => discount(p) > 0), s.vendors, s.at), 10, 4);
  const gifts = noel ? take(mix(live.filter((p) => ["mode", "accessoires", "chaussures", "beaute", "parfums", "jeux", "maison", "tech"].includes(p.category)), s.vendors, s.at), 4, 4) : [];

  // Chaque rayon a sa boîte. Dedans, les boutiques passent à tour de rôle : dix produits du même vendeur restent dans la leur.
  const inCat = (id: CategoryId) => mix(live.filter((p) => p.category === id && !shown.has(p.id)), s.vendors, s.at);
  const all = CATEGORIES.map((c) => ({ ...c, items: inCat(c.id) }));
  const boxes = all.filter((c) => c.items.length >= SHELF_FROM);
  const rest = all.filter((c) => c.items.length && c.items.length < SHELF_FROM).flatMap((c) => c.items);
  const small = (items: Product[]) => {
    const f = fold(items);
    return f.items.length + f.more.length < 6;
  };
  const halves = [...boxes.map((b) => b.items), rest].filter((x) => x.length && small(x)).length;

  const pick = (c: CategoryId | null) => {
    setPicked(c);
    if (c) requestAnimationFrame(() => top.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };
  const chosen = picked ? mix(live.filter((p) => p.category === picked), s.vendors, s.at) : [];

  return (
    <>
      <HomeHero live={live} />
      <div className="bg-page pb-10">
        <div className="wrap">
          <Rayons noel={noel} value={picked} onPick={pick} />

          <div ref={top} className="mt-6 scroll-mb-24 scroll-mt-44" aria-live="polite">
            {picked &&
              (chosen.length ? (
                <Shelf grid title={categoryOf(picked).label} color={TONES[picked]} href={`/recherche?cat=${picked}`} items={chosen} onClose={() => pick(null)} />
              ) : (
                <div className="panel flex items-center gap-4 p-4 sm:p-6">
                  <Jaay pose="dodo" className="w-24 shrink-0 sm:w-32" />
                  <div>
                    <p className="text-lg font-bold sm:text-xl">{categoryOf(picked).label} : personne ne vend encore ici.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/vendeur" className="btn btn-madd btn-sm">
                        Je vends ici
                      </Link>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => pick(null)}>
                        Voir le reste
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {!picked && (
            <div className="grid gap-4 sm:gap-5 lg:grid-flow-dense lg:grid-cols-2">
              <Again s={s} live={live} />
              {open.length >= 3 && <Shops items={open} at={s.at} />}
              <Shelf title="Bientôt fini" color="#c4203a" href="/recherche?dispo=1" items={hurry} />
              <Shelf title="Promos" color="#c4203a" href="/recherche?promo=1" items={promos} />
              {boxes.map((c) => (
                <Shelf key={c.id} half={small(c.items)} title={c.label} color={TONES[c.id]} href={`/recherche?cat=${c.id}`} items={c.items} />
              ))}
              <Shelf half={small(rest)} title="Un peu de tout" color="#0f1a3c" href="/recherche" items={rest} />
              {halves % 2 === 1 && <SellBox />}
            </div>
          )}
          {noel && s.ready && (gifts.length > 0 || !live.length) && <GiftShelf items={gifts} />}

          <Handover />
          <WishBox />

          {/* Les sacs, puis le car ferme la page. */}
          <Goods />
          {noel && <CarRoad />}
        </div>
      </div>
    </>
  );
}

/** Comble la place à côté d'un rayon seul. */
function SellBox() {
  return (
    <Link href="/vendeur" className="shelf lift hidden items-center justify-between gap-4 overflow-hidden !p-7 lg:flex" style={{ background: "#ff6b1a", color: "#0f1a3c" }}>
      <span>
        <span className="display block text-4xl leading-none">Et toi, tu vends quoi ?</span>
        <span className="mt-3 block text-lg font-medium">Ouvre ta boutique, c&apos;est gratuit.</span>
        <span className="shelf-more mt-5">Je vends ici</span>
      </span>
      <Jaay pose="coucou" className="-mb-7 w-52 shrink-0 self-end" />
    </Link>
  );
}

function Shops({ items, at }: { items: Vendor[]; at: number }) {
  // L'heure d'arrivée : l'ordre ne bouge pas pendant qu'on regarde.
  const [since] = useState(at);
  return (
    <section className="panel min-w-0 p-3 sm:p-4 lg:col-span-2">
      <h2 className="mb-3 px-1 text-xl font-bold sm:text-2xl">Ouvert en ce moment</h2>
      <Carousel className="flex gap-3">
        {fair(items, since).slice(0, 15).map((v) => (
          <Link key={v.id} href={`/v/${v.slug}`} className="group flex w-60 rounded-xl bg-page shrink-0 snap-start items-center gap-3 p-3">
            <ShopLogo vendor={v} size={56} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold group-hover:underline">{v.shopName}</span>
              <span className="flex gap-2 text-sm text-ink-soft">
                <span className="truncate">{v.firstName}</span>
                <Rating vendor={v} />
              </span>
            </span>
          </Link>
        ))}
      </Carousel>
    </section>
  );
}

/** Déjà client : reprendre la même chose en un geste, sans repasser par WhatsApp. */
function Again({ s, live }: { s: State; live: Product[] }) {
  const past = s.orders
    .filter((o, i, all) => o.status === "done" && all.findIndex((x) => x.vendorId === o.vendorId && orderLines(x) === orderLines(o)) === i)
    .filter((o) => o.items.some((i) => live.some((p) => p.id === i.productId)))
    .slice(0, 3);
  if (!past.length) return null;
  return (
    <section className="panel min-w-0 p-3 sm:p-4 lg:col-span-2">
      <div className="mb-3 px-1 flex items-center justify-between gap-4">
        <h2 className="title">Reprendre la même chose</h2>
        <Link href="/commandes" className="more shrink-0">
          Mes commandes
        </Link>
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {past.map((o) => {
          const first = o.items.find((i) => live.some((p) => p.id === i.productId))!;
          return (
            <li key={o.id} className="panel flex items-center gap-3 p-3 text-sm">
              <ProductImage src={first.image} className="h-14 w-14 shrink-0 rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{orderLines(o)}</span>
                <span className="block truncate text-ink-soft">
                  {o.shopName}, {formatPrice(o.total)}
                </span>
              </span>
              <button className="btn btn-madd btn-sm" onClick={() => actions.order({ productId: first.productId!, qty: Object.fromEntries(o.items.filter((i) => i.productId).map((i) => [i.productId!, i.qty])) })}>
                Reprendre
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
