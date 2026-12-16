"use client";

import { Jaay } from "@/components/Jaay";
import { rv } from "@/lib/motion";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Bell, BellRing, ChevronRight, Clock, Handshake, MessageCircle, Share2 } from "lucide-react";
import { categoryOf, formatPrice, formatUntil, isLive, waLink } from "@/lib/catalog";
import { actions, followersOf, useStore } from "@/lib/store";
import { DiscountTag, Price, ProductCard, ProductImage, ShopLogo } from "@/components/ProductCard";
import { FollowButton } from "@/components/FollowButton";
import { WhatsAppIcon } from "@/components/icons";
import { Carousel } from "@/components/Carousel";
import type { Product, Vendor } from "@/lib/types";

export default function ProductPage() {
  return (
    <Suspense>
      <ProductView />
    </Suspense>
  );
}

function ProductView() {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  const p = s.products.find((x) => x.id === id);
  const v = s.vendors.find((x) => x.id === p?.vendorId);

  useEffect(() => {
    if (id) actions.viewed(id);
  }, [id]);

  if (!p || !v) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Ce produit n&apos;existe plus.</h1>
        <Link href="/" className="btn btn-madd mt-6">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  const live = isLive(p, v);
  const more = s.products.filter((x) => x.vendorId === v.id && x.id !== p.id);
  const similar = s.products.filter((x) => x.category === p.category && x.vendorId !== v.id);
  const cat = categoryOf(p.category);

  return (
    <div className="mx-auto max-w-7xl px-3 pb-28 pt-3 sm:px-4 sm:pb-6">
      <div className="read-progress fixed inset-x-0 top-0 z-50 h-[3px] bg-madd" />
      <nav className="flex items-center gap-1 py-1 text-xs text-ink-soft">
        <Link href="/" className="hover:underline">
          Accueil
        </Link>
        <ChevronRight size={14} />
        <Link href={`/recherche?cat=${cat.id}`} className="hover:underline">
          {cat.label}
        </Link>
        <ChevronRight size={14} />
        <span className="truncate text-ink">{p.name}</span>
      </nav>

      <div className="box mt-2 grid gap-6 p-3 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_300px] lg:items-start">
        <Gallery product={p} live={live} />

        <div className="rise min-w-0" style={{ "--i": 1 } as React.CSSProperties}>
          <Link href={`/v/${v.slug}`} className="link-draw text-sm font-semibold text-madd-dark">
            {v.shopName}
          </Link>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{p.name}</h1>
          {p.orders >= 5 && <p className="mt-2 text-sm text-ink-soft">{p.orders} commandes cette semaine</p>}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Price value={p.price} className="text-3xl" />
            {p.unit && <span className="text-ink-soft">{p.unit}</span>}
            <DiscountTag product={p} />
          </div>
          {p.oldPrice && p.oldPrice > p.price && (
            <p className="text-sm text-ink-soft">
              Prix habituel : <span className="line-through">{formatPrice(p.oldPrice)}</span>
            </p>
          )}

          <hr className="my-5 border-line" />
          <h2 className="font-semibold">À propos</h2>
          <p className="mt-1 leading-relaxed text-ink-soft">{p.description}</p>

          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-soft">Catégorie</dt>
            <dd>{cat.label}</dd>
            <dt className="text-ink-soft">Vendu par</dt>
            <dd>
              {v.firstName}, {v.promo}
            </dd>
            {p.until && (
              <>
                <dt className="text-ink-soft">Disponible</dt>
                <dd>aujourd&apos;hui jusqu&apos;à {formatUntil(p.until)}</dd>
              </>
            )}
            <dt className="text-ink-soft">Paiement</dt>
            <dd>en main propre, à la remise</dd>
          </dl>

          <div className="mt-6 flex items-end gap-3">
            <Jaay pose="telephone" className="hidden w-16 shrink-0 sm:block" alt="" />
          <div className="grid flex-1 grid-cols-3 gap-2 text-center text-xs text-ink-soft">
            <Step icon={<MessageCircle size={20} />} text="Tu commandes sur WhatsApp" />
            <Step icon={<Clock size={20} />} text="Vous fixez l'heure ensemble" />
            <Step icon={<Handshake size={20} />} text="Tu paies à la remise" />
          </div>
          </div>
        </div>

        <BuyBox product={p} vendor={v} live={live} />
      </div>

      <Strip title={`Aussi chez ${v.shopName}`} items={more} />
      <Strip title="Tu pourrais aimer" items={similar} />

      <MobileBar product={p} vendor={v} live={live} />
    </div>
  );
}

function Gallery({ product, live }: { product: Product; live: boolean }) {
  const all = [product.image, ...(product.gallery ?? [])].filter(Boolean) as string[];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const cur = all[i] ?? product.image;
  return (
    <div className="rise flex flex-col-reverse gap-3 sm:flex-row">
      {all.length > 1 && (
        <div className="flex gap-2 sm:flex-col">
          {all.map((src, k) => (
            <button
              key={src}
              onMouseEnter={() => setI(k)}
              onClick={() => setI(k)}
              className={`overflow-hidden rounded-lg ring-2 ring-offset-2 transition duration-300 ${
                k === i ? "ring-madd" : "opacity-70 ring-transparent hover:opacity-100 hover:ring-line"
              }`}
              aria-label={`Photo ${k + 1}`}
            >
              <ProductImage product={product} src={src} className="h-16 w-16" />
            </button>
          ))}
        </div>
      )}
      {/* Loupe : au survol, la photo grossit là où se trouve la souris */}
      <div
        className="relative aspect-square w-full flex-1 cursor-zoom-in overflow-hidden rounded-xl sm:w-auto sm:self-start"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <ProductImage
          key={cur}
          product={product}
          src={cur}
          eager
          className={`fade-in h-full w-full ${live ? "" : "[&_img]:grayscale"}`}
        />
        <div
          className="pointer-events-none absolute inset-0 hidden bg-no-repeat transition-opacity duration-300 sm:block"
          style={{
            backgroundImage: cur ? `url(${cur})` : undefined,
            backgroundSize: "220%",
            backgroundPosition: zoom ? `${zoom.x}% ${zoom.y}%` : "50% 50%",
            opacity: zoom ? 1 : 0,
            filter: live ? undefined : "grayscale(1)",
          }}
        />
      </div>
    </div>
  );
}

function BuyBox({ product: p, vendor: v, live }: { product: Product; vendor: Vendor; live: boolean }) {
  const s = useStore();
  const alerted = s.alerts.includes(p.id);
  const [copied, setCopied] = useState(false);
  return (
    <aside className="rise h-fit rounded-xl border border-line p-4 lg:sticky lg:top-32" style={{ "--i": 2 } as React.CSSProperties}>
      <Price value={p.price} className="text-2xl" />
      <p className="mt-2 text-sm">
        {live ? (
          <span className="font-semibold text-ok">En stock</span>
        ) : (
          <span className="font-semibold text-bad">Indisponible pour le moment</span>
        )}
        {live && p.stock !== undefined && p.stock <= 5 && <span className="text-bad"> · plus que {p.stock}</span>}
      </p>
      {!live && p.waiting > 0 && (
        <p className="mt-1 text-sm text-ink-soft">
          {p.waiting} personne{p.waiting > 1 ? "s attendent" : " attend"} son retour
        </p>
      )}

      <div className="mt-4 hidden sm:block">
        <MainAction product={p} vendor={v} live={live} />
      </div>
      {!live && alerted && <p className="mt-2 text-xs text-ink-soft">On te prévient dès que c&apos;est de nouveau disponible.</p>}

      <button
        onClick={() => {
          navigator.clipboard?.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="btn btn-ghost mt-2 w-full"
      >
        <Share2 size={17} /> <span key={String(copied)} className="fade-in">{copied ? "Lien copié" : "Partager"}</span>
      </button>

      <hr className="my-4 border-line" />
      <Link href={`/v/${v.slug}`} className="group flex items-center gap-3 rounded-xl transition-colors">
        <ShopLogo vendor={v} size={42} />
        <span className="min-w-0">
          <span className="block truncate font-semibold transition-colors group-hover:text-madd-dark">{v.shopName}</span>
          <span className="block text-xs text-ink-soft">
            {followersOf(s, v)} abonnés · {v.selling ? "ouvert" : "fermé aujourd'hui"}
          </span>
        </span>
      </Link>
      <div className="mt-3">
        <FollowButton vendorId={v.id} />
      </div>
    </aside>
  );
}

function MainAction({ product: p, vendor: v, live, short = false }: { product: Product; vendor: Vendor; live: boolean; short?: boolean }) {
  const s = useStore();
  const alerted = s.alerts.includes(p.id);
  if (live)
    return (
      <a href={waLink(v, p)} target="_blank" rel="noreferrer" onClick={() => actions.ordered(p.id)} className="btn btn-wa w-full py-3.5">
        <WhatsAppIcon size={20} /> {short ? "Commander" : "Commander sur WhatsApp"}
      </a>
    );
  return (
    <button onClick={() => actions.toggleAlert(p.id)} className={`btn w-full py-3.5 ${alerted ? "btn-ghost" : "btn-madd"}`}>
      {alerted ? <BellRing size={19} /> : <Bell size={19} />}
      {alerted ? "Alerte activée" : "Me prévenir"}
    </button>
  );
}

/** Téléphone : prix + bouton toujours visibles en bas. */
function MobileBar(props: { product: Product; vendor: Vendor; live: boolean }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/90 px-3 backdrop-blur-lg py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:hidden">
      <Price value={props.product.price} className="shrink-0 text-lg" />
      <div className="flex-1">
        <MainAction {...props} short />
      </div>
    </div>
  );
}

function Step({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="group flex flex-col items-center gap-1.5 rounded-xl bg-page px-2 py-3 transition duration-300 hover:-translate-y-0.5 hover:bg-madd-soft">
      <span className="text-navy transition-transform duration-500 group-hover:scale-110 group-hover:text-madd-dark">{icon}</span>
      {text}
    </div>
  );
}

function Strip({ title, items }: { title: string; items: Product[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 {...rv()} className="mb-3 text-xl font-bold">
        {title}
      </h2>
      <Carousel className="grid auto-cols-[46%] grid-flow-col gap-3 pb-3 pt-1 sm:auto-cols-[calc((100%-3.75rem)/6)]">
        {items.slice(0, 12).map((x, k) => (
          <div key={x.id} {...rv(Math.min(k, 6))} className="grid snap-start">
            <ProductCard product={x} />
          </div>
        ))}
      </Carousel>
    </section>
  );
}
