"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Bike, MapPin, MessageCircle } from "lucide-react";
import { categoryOf, discount, formatPrice, formatUntil, isLive, unitOf } from "@/lib/catalog";
import { actions, useStore } from "@/lib/store";
import type { CategoryId, Product, Vendor } from "@/lib/types";
import { BackButton } from "./BackButton";
import { ChatButton, ReplyTime } from "./Chat";
import { FollowButton } from "./FollowButton";
import { Jaay } from "./Jaay";
import { LikeButton } from "./LikeButton";
import { useNoel } from "./Noel";
import { DiscountTag, Hurry, Price, ProductImage, Rating, ShopLogo } from "./ProductCard";
import { ReportButton } from "./ReportButton";
import { PayList } from "./Pay";
import { Reviews } from "./Reviews";
import { Row } from "./Row";
import { ShareButton } from "./Share";
import { VideoLink } from "./VideoLink";

export function Missing({ title }: { title: string }) {
  return (
    <div className="wrap flex flex-col items-center py-16 text-center">
      <Jaay pose="cherche" className="w-36" />
      <h1 className="mt-6 text-2xl font-bold">{title}</h1>
      <Link href="/" className="btn btn-madd mt-5">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}

/** Ce que Jaay dit du rayon. Jamais du produit lui-même : il ne l'a pas goûté. */
const SAYS: Partial<Record<CategoryId, string>> = {
  manger: "Rien que de regarder, j'ai faim.",
  boissons: "Moi, j'ai toujours soif.",
  mode: "Et tu comptes sortir sans ?",
  accessoires: "Moi, j'ai déjà ma poche.",
  chaussures: "Avec mes pieds, j'ai jamais ma taille.",
  beaute: "Même moi, je me fais beau.",
  parfums: "Dans l'amphi, on va te suivre.",
  jeux: "Je te préviens, je triche.",
  maison: "Ta chambre va te remercier.",
  tech: "Et ne viens pas l'emprunter à tes voisins.",
  fournitures: "Au moins, t'auras pas d'excuse.",
  services: "Laisse faire quelqu'un qui sait.",
};

export function ProductView() {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  const p = s.products.find((x) => x.id === id);
  const v = s.vendors.find((x) => x.id === p?.vendorId);
  // Le prix ne revient dans la barre du bas que lorsqu'il n'est plus visible en haut.
  const price = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(true);
  const shown = !!p && !!v;
  useEffect(() => {
    if (!price.current) return;
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting || e.boundingClientRect.top > 0), { rootMargin: "-120px 0px 0px 0px" });
    o.observe(price.current);
    return () => o.disconnect();
  }, [shown, id]);
  if (!p || !v) return s.ready ? <Missing title="Ce produit n'est plus en vente." /> : <div className="min-h-[70vh]" />;

  const live = isLive(p, v);
  const cat = categoryOf(p.category);
  return (
    <div className="wrap pb-20 pt-4 sm:pb-0">
      <div className="flex items-center gap-3">
        <BackButton />
        <nav aria-label="Fil d'Ariane" className="flex min-w-0 items-center text-sm text-ink-soft">
          <Link href="/" className="flex min-h-11 items-center px-1 hover:underline">
            Accueil
          </Link>
          /
          <Link href={`/recherche?cat=${cat.id}`} className="flex min-h-11 items-center px-1 hover:underline">
            {cat.label}
          </Link>
        </nav>
      </div>

      <div className="mt-3 grid gap-6 md:grid-cols-2 lg:grid-cols-[minmax(0,600px)_minmax(0,46rem)] lg:gap-12">
        <Gallery key={p.id} product={p} live={live} />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight sm:text-4xl">{p.name}</h1>
          <div className="mt-2 flex flex-wrap gap-x-3 text-sm text-ink-soft">
            <Link href={`/v/${v.slug}`} className="text-ink underline underline-offset-2">
              {v.shopName}
            </Link>
            <Rating vendor={v} />
            {p.orders >= 3 && <span>{p.orders} clients cette semaine</span>}
          </div>

          <div className="buy tone-yellow mt-5">
          <div ref={price} className="flex flex-wrap items-center gap-x-3">
            {p.priceFrom && <span>À partir de</span>}
            <Price value={p.price} className="display text-5xl sm:text-6xl" />
            {unitOf(p.unit) && <span>{unitOf(p.unit)}</span>}
            {discount(p) > 0 && <s>{formatPrice(p.oldPrice!)}</s>}
            <DiscountTag product={p} />
          </div>
          <p className="buy-say">{live ? SAYS[p.category] : "J'arrive trop tard, moi aussi."}</p>
          <Jaay pose={live ? "coucou" : "cherche"} first className="buy-jaay" sizes="160px" />
          </div>

          <div className="mt-5">
            {live ? (
              <>
                <p className="mb-3 empty:hidden">
                  <Hurry product={p} at={s.at} />
                </p>
                <div className="hidden sm:block">
                  <MainAction product={p} live />
                </div>
                {p.priceFrom && <p className="mt-3 text-sm">Explique ton besoin en commandant. {v.firstName} te propose un prix final, et rien ne commence avant ton accord.</p>}
                <DeliveryLine vendor={v} />
              </>
            ) : (
              <SoldOut product={p} vendor={v} />
            )}
          </div>

          {s.chat && s.shop?.id !== v.id && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <ChatButton shop={v.id} product={p.id}>
                <MessageCircle size={18} /> Poser une question
              </ChatButton>
              <span className="text-sm text-ink-soft">
                <ReplyTime minutes={v.reply} />
              </span>
            </div>
          )}
          <div className="mt-5 rounded-[14px] bg-page p-3.5">
            <p className="font-bold">Tu paies {v.firstName} directement</p>
            {v.pay?.length ? <PayList pay={v.pay} size={32} className="mt-2.5" /> : <p className="text-sm text-ink-soft">Demande-lui s&apos;il prend Wave ou Orange Money.</p>}
          </div>
          <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {[
              { icon: <MapPin size={22} />, title: "Remis à l'ESP", text: "Vous choisissez l'endroit" },
              { icon: <BadgeCheck size={22} />, title: "Boutique validée", text: "Notre équipe a accepté son ouverture" },
            ].map((x) => (
              <li key={x.title} className="flex items-center gap-3 rounded-[14px] bg-page p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-madd-soft text-madd-dark">{x.icon}</span>
                <span className="text-sm">
                  <b className="block">{x.title}</b>
                  <span className="text-ink-soft">{x.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <VideoLink key={p.id} url={p.video} name={p.name} />
          {!!p.options?.length && <p className="mt-5 text-sm"><b>Au choix :</b> {p.options.join(", ")}</p>}
          {p.description && <p className="mt-6 whitespace-pre-line border-t border-line pt-5 leading-relaxed">{p.description}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Link href={`/v/${v.slug}`} className="group flex min-w-0 basis-full items-center gap-3 sm:flex-1 sm:basis-0">
              <ShopLogo vendor={v} size={48} />
              <span className="min-w-0">
                <span className="block truncate font-semibold group-hover:underline">{v.shopName}</span>
                <span className="block truncate text-sm text-ink-soft">{[v.firstName, v.promo].filter(Boolean).join(", ")}</span>
              </span>
            </Link>
            <FollowButton vendorId={v.id} />
            <ShareButton title={p.name} />
          </div>
          <div className="mt-4">
            <ReportButton shopId={v.id} productId={p.id} />
          </div>
        </div>
      </div>

      <Reviews vendor={v} invite />
      <Row title="Dans la même boutique" items={s.products.filter((x) => x.vendorId === v.id && x.id !== p.id)} />
      <Row title="Du même genre" items={s.products.filter((x) => x.category === p.category && x.vendorId !== v.id)} />

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-line bg-paper px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:hidden">
        {/* Le haut de l'écran est loin du pouce : le retour est aussi ici. */}
        <BackButton bar />
        {!seen && (
          <span className="shrink-0">
            {p.priceFrom && <span className="block text-xs">À partir de</span>}
            <Price value={p.price} className="text-xl" />
          </span>
        )}
        <div className="flex-1">
          <MainAction product={p} live={live} />
        </div>
      </div>
    </div>
  );
}

/** Ce que la flemme veut savoir : où, quand, combien. */
export function DeliveryLine({ vendor: v }: { vendor: Vendor }) {
  const d = v.delivery;
  if (!d) return null;
  return (
    <p className="mt-3 flex gap-3 rounded-[14px] bg-madd-soft p-3.5 text-sm">
      <Bike size={22} className="shrink-0" aria-hidden="true" />
      <span>
        <b>{v.firstName} te l&apos;apporte</b>, {d.fee ? `${formatPrice(d.fee)} en plus` : "sans frais"}
        {d.min > 0 && `, à partir de ${formatPrice(d.min)}`}.
        <span className="block text-ink-soft">{[d.places.join(", "), d.when].filter(Boolean).join(". ")}</span>
      </span>
    </p>
  );
}

function SoldOut({ product: p, vendor: v }: { product: Product; vendor: Vendor }) {
  const why = p.available && !v.selling ? `${v.firstName} ne vend pas en ce moment.` : p.expired && p.available ? `C'est fini pour aujourd'hui (vente jusqu'à ${formatUntil(p.until!)}).` : "Il n'y en a plus pour l'instant.";
  return (
    <div className="rounded-[14px] bg-page p-4">
      <div className="flex items-center gap-4">
        <Jaay pose="dodo" className="w-24 shrink-0" />
        <p>
          <span className="font-semibold">{why}</span>
          {p.waiting > 0 && (
            <span className="block text-sm text-ink-soft">
              {p.waiting} {p.waiting > 1 ? "personnes attendent" : "personne attend"} son retour.
            </span>
          )}
        </p>
      </div>
      <div className="mt-3 hidden sm:block">
        <MainAction product={p} live={false} />
      </div>
    </div>
  );
}

function MainAction({ product: p, live }: { product: Product; live: boolean }) {
  const s = useStore();
  const on = s.alerts.includes(p.id);
  if (s.shop?.id === p.vendorId)
    return (
      <Link href={`/vendeur/produit/${p.id}`} className="btn btn-navy w-full py-3.5">
        Modifier mon produit
      </Link>
    );
  if (live)
    return (
      <button onClick={() => actions.order({ productId: p.id })} className="btn btn-madd w-full py-3.5">
        Commander
      </button>
    );
  return (
    <button onClick={() => actions.alert(p.id)} aria-pressed={on} className={`btn w-full py-3.5 ${on ? "btn-ghost" : "btn-navy"}`}>
      {on ? "On te préviendra ici" : "Me prévenir du retour"}
    </button>
  );
}

function Gallery({ product: p, live }: { product: Product; live: boolean }) {
  const [i, setI] = useState(0);
  const noel = useNoel();
  return (
    <div>
      <div className="relative">
      <ProductImage src={p.images[i]} alt={p.name} eager big className={`aspect-square rounded-[18px] md:max-h-[600px] ${live ? "" : "opacity-60"}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {noel && <img src="/noel/noeud.webp" alt="" className="photo-bow" draggable={false} />}
      <LikeButton product={p} big />
      </div>
      {p.images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {p.images.map((src, k) => (
            <button key={src} onClick={() => setI(k)} aria-label={`Photo ${k + 1}`} aria-pressed={k === i} className={`rounded-xl border-2 p-0.5 ${k === i ? "border-select" : "border-transparent"}`}>
              <ProductImage src={src} className="h-16 w-16 rounded-lg" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
