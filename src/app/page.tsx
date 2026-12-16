import { requestNow } from "@/lib/server/now";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { categoryOf, isLive } from "@/lib/catalog";
import { getProducts, getTrending, getVendors } from "@/lib/data";
import type { CategoryId, Product, Vendor } from "@/lib/types";
import { ProductCard, ProductImage, ShopLogo } from "@/components/ProductCard";
import { Carousel } from "@/components/Carousel";
import { HomeHero } from "@/components/HomeHero";
import { Photo } from "@/components/Photo";

/** Les tuiles regroupent des catégories ; leur contenu vient des vrais produits (plus d'identifiants en dur). */
const TILES: { title: string; cats: CategoryId[] }[] = [
  { title: "Manger entre deux cours", cats: ["manger"] },
  { title: "Boissons fraîches", cats: ["boissons"] },
  { title: "Pour tes cours", cats: ["impression", "fournitures", "services"] },
  { title: "Mode et tech", cats: ["mode", "tech"] },
];

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const [products, vendors, trending] = await Promise.all([getProducts(), getVendors(), getTrending(12)]);
  const now = await requestNow();
  const byId = new Map(vendors.map((v) => [v.id, v]));
  const vendorOf = (p: Product) => byId.get(p.vendorId);
  const live = products.filter((p) => isLive(p, vendorOf(p), now));
  const productById = new Map(products.map((p) => [p.id, p]));
  const top = trending.map((t) => productById.get(t.productId)).filter((p): p is Product => Boolean(p) && isLive(p!, vendorOf(p!), now));
  const deals = live.filter((p) => p.oldPrice && p.oldPrice > p.price);
  const cheap = live.filter((p) => p.price <= 500).sort((a, b) => a.price - b.price);
  const open = vendors.filter((v) => v.selling);

  return (
    <div>
      <HomeHero liveCount={live.length} open={open} />

      <div className="relative z-10 mx-auto max-w-7xl px-3 sm:px-4">
        <Row title="Disponible maintenant" href="/recherche?dispo=1" items={live} byId={byId} now={now} first />

        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TILES.map((t) => {
            const items = products
              .filter((p) => t.cats.includes(p.category))
              .sort((a, b) => Number(isLive(b, vendorOf(b), now)) - Number(isLive(a, vendorOf(a), now)))
              .slice(0, 4);
            if (!items.length) return null;
            return (
              <section key={t.title} className="box flex flex-col p-3 sm:p-4">
                <h2 className="text-[15px] font-bold leading-tight sm:text-lg">{t.title}</h2>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
                  {items.map((p) => (
                    <Link key={p.id} href={`/p/${p.id}`} className="group">
                      <ProductImage path={p.imagePath} name={p.name} sizes="(max-width: 640px) 22vw, 120px" className="zoom aspect-square rounded-[10px]" />
                      <span className="mt-1 block truncate text-xs text-ink-soft group-hover:text-ink sm:text-sm">{p.name}</span>
                    </Link>
                  ))}
                </div>
                <Link href={`/recherche?cat=${t.cats[0]}`} className="mt-3 inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-madd-dark">
                  <span className="link-draw">Tout voir</span>
                  <ChevronRight size={15} aria-hidden="true" />
                  <span className="sr-only">: {categoryOf(t.cats[0]).label}</span>
                </Link>
              </section>
            );
          })}
        </div>

        <Row title="Les plus contactés cette semaine" href="/recherche" items={top} byId={byId} now={now} />
        <Row title="Promos" href="/recherche?dispo=1" items={deals} byId={byId} now={now} />
        <Row title="Petits prix (500 FCFA max)" href="/recherche?max=500&dispo=1&tri=prix_asc" items={cheap} byId={byId} now={now} />

        {vendors.length > 0 && (
          <section className="mt-10" aria-labelledby="boutiques">
            <h2 id="boutiques" className="mb-3 text-xl font-bold sm:text-2xl">
              Boutiques du campus
            </h2>
            <Carousel label="Boutiques du campus" className="-mx-3 flex gap-3 px-3 pb-3 pt-1 sm:mx-0 sm:px-0">
              {vendors.map((v) => {
                const star = products.find((p) => p.vendorId === v.id && p.imagePath);
                return (
                  <Link key={v.id} href={`/v/${v.slug}`} className="box lift group w-52 shrink-0 snap-start overflow-hidden">
                    <ProductImage path={star?.imagePath ?? null} name="" sizes="208px" className="zoom aspect-[4/3]" />
                    <span className="flex items-center gap-2.5 p-3">
                      <ShopLogo vendor={v} size={36} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{v.shopName}</span>
                        <span className={`flex items-center gap-1.5 text-xs ${v.selling ? "text-ok" : "text-ink-soft"}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${v.selling ? "bg-ok" : "bg-ink-soft/50"}`} aria-hidden="true" />
                          {v.selling ? "Ouvert" : "Fermé aujourd'hui"}
                          {v.isDemo && <span className="ml-1 rounded bg-page px-1 text-ink-soft">Démo</span>}
                        </span>
                      </span>
                    </span>
                  </Link>
                );
              })}
            </Carousel>
          </section>
        )}

        <section className="relative mt-10 overflow-hidden rounded-[20px] bg-navy text-white">
          <div className="absolute inset-0 opacity-30">
            <Photo src="/demo/campus.webp" sizes="100vw" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/80 to-navy/30" />
          <div className="relative max-w-xl p-6 sm:p-12">
            <h2 className="text-2xl font-bold leading-tight sm:text-4xl">Tu vends quelque chose ?</h2>
            <p className="mt-2 text-white/85">Ouvre ta boutique gratuitement. Tout le campus te trouve.</p>
            <Link href="/vendeur" className="btn btn-madd mt-6 px-6 py-3">
              Ouvrir ma boutique <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function Row({ title, href, items, byId, now, first = false }: { title: string; href: string; items: Product[]; byId: Map<string, Vendor>; now: number; first?: boolean }) {
  if (!items.length) return null;
  const id = `row-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <section className={first ? "mt-5 sm:mt-10" : "mt-10"} aria-labelledby={id}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 id={id} className="text-xl font-bold sm:text-2xl">
          {title}
        </h2>
        <Link href={href} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-madd-dark">
          <span className="link-draw">Tout voir</span>
          <ChevronRight size={15} aria-hidden="true" />
          <span className="sr-only">: {title}</span>
        </Link>
      </div>
      <Carousel label={title} className="-mx-3 grid auto-cols-[46%] grid-flow-col gap-3 px-3 pb-3 pt-1 sm:mx-0 sm:auto-cols-[calc((100%-3.75rem)/6)] sm:px-0">
        {items.slice(0, 12).map((p) => (
          <div key={p.id} className="grid snap-start">
            <ProductCard product={p} vendor={byId.get(p.vendorId)} now={now} />
          </div>
        ))}
      </Carousel>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-3 pt-6 sm:px-4" aria-busy="true">
      <div className="mx-auto h-24 max-w-2xl rounded-2xl bg-white/60 sm:h-56" />
      <div className="mt-6 grid auto-cols-[46%] grid-flow-col gap-3 overflow-hidden sm:auto-cols-[calc((100%-3.75rem)/6)]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton aspect-[3/4] rounded-[14px]" />
        ))}
      </div>
      <p className="sr-only">Chargement des produits…</p>
    </div>
  );
}
