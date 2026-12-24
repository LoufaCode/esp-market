"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, discount, formatPrice, isLive, orderLines } from "@/lib/catalog";
import { actions, useStore, type State } from "@/lib/store";
import { Carousel } from "@/components/Carousel";
import { Film } from "@/components/Film";
import { HomeHero } from "@/components/HomeHero";
import { Jaay } from "@/components/Jaay";
import { CarRoad, GiftShelf } from "@/components/Noel";
import { Goods, HowItWorks, Handover } from "@/components/Marque";
import { ProductCard, ProductImage, Rating, ShopLogo } from "@/components/ProductCard";
import { Row } from "@/components/Row";
import { WishBox } from "@/components/Wish";
import { isNoel } from "@/lib/saison";
import type { Product, Vendor } from "@/lib/types";
import { mix } from "@/lib/vitrine";

/** En dessous, découper le catalogue en rangées ferait des rangées presque vides : tout va dans le fil. */
const ROWS_FROM = 12;

export default function Home() {
  const s = useStore();
  const vendorOf = (id: string) => s.vendors.find((v) => v.id === id);
  const live = s.products.filter((p) => isLive(p, vendorOf(p.vendorId)));
  const noel = isNoel(s.at);
  const open = s.vendors.filter((v) => v.selling && live.some((p) => p.vendorId === v.id));

  // Un produit n'apparaît qu'une fois sur la page : la première rangée qui le veut le garde.
  const shown = new Set<string>();
  const take = (items: Product[], max: number, min: number) => {
    const left = items.filter((p) => !shown.has(p.id)).slice(0, max);
    if (live.length < ROWS_FROM || left.length < min) return [];
    left.forEach((p) => shown.add(p.id));
    return left;
  };
  const soon = live
    .filter((p) => p.until || (p.stock !== null && p.stock <= 5))
    .sort((a, b) => (a.until ?? "99").localeCompare(b.until ?? "99"));
  const hurry = take(soon, 3, 1);
  const promos = take(live.filter((p) => discount(p) > 0).sort((a, b) => discount(b) - discount(a)), 10, 3);
  const gifts = noel ? take(mix(live.filter((p) => ["mode", "chaussures", "beaute", "maison", "tech"].includes(p.category)), s.vendors, s.at), 4, 4) : [];
  const top = take(live.filter((p) => p.orders >= 3).sort((a, b) => b.orders - a.orders), 5, 3);
  const cheap = take(live.filter((p) => p.price <= 500).sort((a, b) => a.price - b.price), 10, 4);
  const feed = mix(live.filter((p) => !shown.has(p.id)), s.vendors, s.at);

  return (
    <div className="wrap pt-4">
      <HomeHero live={live} side={hurry} />

      <section className={noel ? "" : "mt-8"}>
        <h2 className="sr-only">Catégories</h2>
        <Carousel className="-mx-4 flex gap-4 px-4 pb-4 sm:-mx-2 sm:gap-5 sm:px-2">
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.id}
              href={`/recherche?cat=${c.id}`}
              className={`group w-[6.75rem] shrink-0 snap-start text-center text-base font-medium sm:w-[10.5rem] sm:text-lg ${noel ? "ornament" : ""}`}
              style={{ "--cord": `${[28, 48, 36, 56, 32][i % 5]}px` } as React.CSSProperties}
            >
              <span className={noel ? "ball" : undefined}>
                <ProductImage tiny src={`/rayons/${c.id}.webp`} className={`aspect-square ${noel ? "rounded-full" : "rounded-xl"}`} />
              </span>
              <span className="mt-1.5 block group-hover:underline">{c.label}</span>
            </Link>
          ))}
        </Carousel>
      </section>

      {/* Peu de produits : on explique d'abord. Ensuite, les produits passent devant. */}
      {live.length < ROWS_FROM && <Film />}
      <Again s={s} live={live} />
      <Row title="Promos" href="/recherche?promo=1" items={promos} tone="navy" />
      <Row title="Les plus commandés cette semaine" items={top} />
      {noel && s.ready && (gifts.length > 0 || !live.length) && <GiftShelf items={gifts} />}
      <Row title="Moins de 500 FCFA" href="/recherche?max=500" items={cheap} />
      <Shops items={open} />

      {live.length >= ROWS_FROM && <Film />}
      <HowItWorks />

      {feed.length > 0 && <Feed items={feed} title={shown.size ? "Et aussi sur le campus" : "En vente sur le campus"} />}

      <Handover />
      <WishBox />
      <Goods />

      {noel && <CarRoad />}

      {live.length > 0 && !s.shop && (
        <section className="rise relative mt-16 overflow-hidden rounded-[18px] bg-navy text-white">
          <div className="grid items-center sm:grid-cols-[1fr_auto]">
            <div className="p-6 sm:p-12">
              <h2 className="display text-4xl sm:text-5xl">Tu vends quelque chose ?</h2>
              <p className="mt-3 max-w-md text-white/80">Ouvre ta boutique. C&apos;est gratuit, et tu gères tes commandes depuis ton téléphone.</p>
              <Link href="/vendeur" className="btn btn-madd mt-6">
                Ouvrir ma boutique
              </Link>
            </div>
            <Jaay pose="telephone" className="mx-auto -mb-24 w-32 sm:-mb-28 sm:mr-20 sm:mt-8 sm:w-44" />
          </div>
        </section>
      )}
    </div>
  );
}

/** Tout le reste du marché. La suite arrive quand on approche du bas : on descend tant qu'on a envie. */
function Feed({ items, title }: { items: Product[]; title: string }) {
  const [n, setN] = useState(20);
  const end = useRef<HTMLDivElement>(null);
  const more = n < items.length;
  useEffect(() => {
    const el = end.current;
    if (!more || !el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setN((x) => x + 20), { rootMargin: "900px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, n]);
  return (
    <section className="mt-12">
      <h2 className="title mb-4">{title}</h2>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5">
        {items.slice(0, n).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {more && <div ref={end} className="h-px" />}
    </section>
  );
}

function Shops({ items }: { items: Vendor[] }) {
  if (items.length < 3) return null;
  return (
    <section className="mt-12">
      <h2 className="title mb-4">Ouvert en ce moment</h2>
      <Carousel className="-mx-4 flex gap-3 px-4 sm:mx-0 sm:px-0">
        {items.slice(0, 15).map((v) => (
          <Link key={v.id} href={`/v/${v.slug}`} className="panel lift group flex w-64 shrink-0 snap-start items-center gap-3 p-3">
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
    <section className="mt-12">
      <div className="mb-4 flex items-center justify-between gap-4">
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
