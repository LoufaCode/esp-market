"use client";

import Link from "next/link";
import { AISLES, CATEGORIES, discount, formatPrice, isLive, orderLines, photo, priceLabel } from "@/lib/catalog";
import { actions, useStore, type State } from "@/lib/store";
import { Carousel } from "@/components/Carousel";
import { HomeHero } from "@/components/HomeHero";
import { Jaay } from "@/components/Jaay";
import { CarRoad, GiftShelf } from "@/components/Noel";
import { Price, ProductImage, Rating, ShopLogo } from "@/components/ProductCard";
import { Row } from "@/components/Row";
import { WishBox } from "@/components/Wish";
import { isNoel } from "@/lib/saison";
import type { Product } from "@/lib/types";

/** Deux bandes côte à côte sur ordi : jamais deux fois la même couleur ensemble. */
const BANDS = ["orange", "navy", "green", "red", "navy", "orange", "red", "green"];

export default function Home() {
  const s = useStore();
  const vendorOf = (id: string) => s.vendors.find((v) => v.id === id);
  const live = s.products.filter((p) => isLive(p, vendorOf(p.vendorId)));
  const cheap = live.filter((p) => p.price <= 500).sort((a, b) => b.orders - a.orders).slice(0, 4);
  const study = live.filter((p) => ["impression", "fournitures", "services"].includes(p.category)).slice(0, 4);
  const top = [...live].filter((p) => p.orders >= 3).sort((a, b) => b.orders - a.orders).slice(0, 5);
  const promos = live.filter((p) => discount(p) > 0).sort((a, b) => discount(b) - discount(a));
  const noel = isNoel(s.at);
  const gifts = noel ? live.filter((p) => ["mode", "chaussures", "beaute", "maison"].includes(p.category)).sort((a, b) => a.price - b.price) : [];
  const open = s.vendors.filter((v) => v.selling);

  return (
    <div className="wrap pt-4">
      <HomeHero live={live} />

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
                <ProductImage tiny src={photo(c.photo)} className={`aspect-square ${noel ? "rounded-full" : "rounded-xl"}`} />
              </span>
              <span className="mt-1.5 block group-hover:underline">{c.label}</span>
            </Link>
          ))}
        </Carousel>
      </section>

      {noel && <GiftShelf />}

      <Row title="Promos" href="/recherche?promo=1" items={promos} tone="orange" />
      <Row title="Dispo maintenant" href="/recherche?dispo=1" items={live} />
      {gifts.length >= 3 && <Row title="Idées cadeaux" items={gifts} tone="green" />}

      {live.length > 0 && (
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ForYou s={s} live={live} />
        <Mini title="Petits prix" href="/recherche?max=500" more="Tout à moins de 500 FCFA" items={cheap} />
        <Mini title="Pour tes cours" href="/recherche?cat=impression" more="Impression et reliure" items={study} />
        {open.length > 0 && (
          <section className="panel lift flex flex-col p-4">
            <h2 className="text-xl font-bold">Ouvert en ce moment</h2>
            <ul className="mt-3 grid gap-3">
              {open.slice(0, 5).map((v) => (
                <li key={v.id}>
                  <Link href={`/v/${v.slug}`} className="group flex items-center gap-3">
                    <ShopLogo vendor={v} size={40} />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium group-hover:underline">{v.shopName}</span>
                      <span className="flex gap-2 text-xs text-ink-soft">
                        <span className="truncate">{v.firstName}</span>
                        <Rating vendor={v} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      )}

      <section className="mt-12">
        <h2 className="title">Tous les rayons</h2>
        <div className="rise-row mt-4 grid gap-4 lg:grid-cols-2">
          {AISLES.map((a, i) => (
            <section key={a.title} className={`band min-w-0 band-${BANDS[i % BANDS.length]} sm:p-5`}>
              <div className="mb-3 flex items-center justify-between gap-4">
                <h3 className="text-xl font-bold sm:text-2xl">{a.title}</h3>
                <Link href={`/recherche?cat=${a.cat}`} className="band-more">
                  Voir le rayon
                </Link>
              </div>
              <Carousel className="-mx-4 flex gap-3 px-4 sm:mx-0 sm:px-0">
                {a.items.map((i) => (
                  <Link key={i.q} href={`/recherche?q=${encodeURIComponent(i.q)}`} className="group w-[9.25rem] shrink-0 snap-start overflow-hidden rounded-xl bg-white text-ink sm:w-[11.5rem]">
                    <ProductImage tiny src={photo(i.photo)} className="aspect-square" />
                    <span className="block truncate px-3 py-2.5 font-medium group-hover:underline">{i.label}</span>
                  </Link>
                ))}
              </Carousel>
            </section>
          ))}
        </div>
      </section>

      {noel && <CarRoad />}

      <WishBox />

      {top.length >= 3 && (
        <section className="mt-12">
          <h2 className="title">Les plus commandés cette semaine</h2>
          <ol className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-4">
            {top.map((p, i) => (
              <li key={p.id} className="border-t border-line py-3 lg:border-0 lg:py-0">
                <Link href={`/p/${p.id}`} className="group flex items-center gap-4 lg:block">
                  <span className="relative block">
                    <ProductImage src={p.images[0]} alt="" className="h-20 w-20 rounded-xl lg:aspect-square lg:h-auto lg:w-full" />
                    <span className="display absolute -bottom-2 left-1 text-4xl text-madd [-webkit-text-stroke:5px_white] [paint-order:stroke_fill] lg:text-6xl">{i + 1}</span>
                  </span>
                  <span className="min-w-0 text-sm lg:mt-4 lg:block">
                    <span className="block font-medium group-hover:underline">{p.name}</span>
                    <span className="block">{priceLabel(p)}</span>
                    <span className="text-ink-soft">{p.orders} commandes</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {CATEGORIES.map((c) => {
        const items = live.filter((p) => p.category === c.id);
        return items.length >= 4 && <Row key={c.id} title={c.label} href={`/recherche?cat=${c.id}`} items={items} />;
      })}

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
    </div>
  );
}

/** La case personnelle : recommander, sinon ce qu'on a regardé, sinon les nouveautés. */
function ForYou({ s, live }: { s: State; live: Product[] }) {
  const past = s.orders.filter((o, i, all) => o.status === "done" && all.findIndex((x) => x.vendorId === o.vendorId && orderLines(x) === orderLines(o)) === i).slice(0, 3);
  if (past.length)
    return (
      <section className="panel lift flex flex-col p-4">
        <h2 className="text-xl font-bold">Reprendre la même chose</h2>
        <ul className="mt-3 grid gap-3">
          {past.map((o) => {
            const first = o.items.find((i) => live.some((p) => p.id === i.productId));
            return (
              <li key={o.id} className="flex items-center gap-3 text-sm">
                <ProductImage src={o.items[0]?.image} className="h-12 w-12 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{orderLines(o)}</span>
                  <span className="text-xs text-ink-soft">{formatPrice(o.total)}</span>
                </span>
                {first && (
                  <button className="btn btn-madd btn-sm" onClick={() => actions.order({ productId: first.productId!, qty: Object.fromEntries(o.items.filter((i) => i.productId).map((i) => [i.productId!, i.qty])) })}>
                    Reprendre
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <Link href="/commandes" className="more mt-auto pt-4">
          Toutes mes commandes
        </Link>
      </section>
    );
  const seen = s.seen.map((id) => s.products.find((p) => p.id === id)).filter((p): p is Product => !!p);
  if (seen.length >= 2) return <Mini title="Tu as regardé" items={seen.slice(0, 4)} />;
  return <Mini title="Nouveau sur le campus" href="/recherche?tri=nouveau" more="Toutes les nouveautés" items={[...live].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4)} />;
}

function Mini({ title, items, href, more }: { title: string; items: Product[]; href?: string; more?: string }) {
  if (!items.length) return null;
  return (
    <section className="panel lift flex flex-col p-4">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {items.map((p) => (
          <Link key={p.id} href={`/p/${p.id}`} className="group min-w-0 text-sm">
            <ProductImage src={p.images[0]} alt="" className="aspect-square rounded-lg" />
            <span className="mt-1 block truncate group-hover:underline">{p.name}</span>
            {p.priceFrom && <span>Dès </span>}
            <Price value={p.price} className="text-base" />
          </Link>
        ))}
      </div>
      {href && (
        <Link href={href} className="more mt-auto pt-4">
          {more}
        </Link>
      )}
    </section>
  );
}
