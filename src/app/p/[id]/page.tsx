import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, Handshake, MessageCircle } from "lucide-react";
import { categoryOf, formatPrice, isLive, lowStock, PUBLIC_COUNT_MIN, waLink } from "@/lib/catalog";
import { getMyFollowsAndAlerts, getProduct, getProducts, getVendors, getViewer } from "@/lib/data";
import { imageUrl } from "@/lib/images";
import { formatUntil } from "@/lib/time";
import { requestNow } from "@/lib/server/now";
import type { Product, Vendor } from "@/lib/types";
import { DiscountTag, Price, ProductCard, ShopLogo } from "@/components/ProductCard";
import { FollowButton } from "@/components/FollowButton";
import { AlertButton } from "@/components/AlertButton";
import { ShareButton } from "@/components/ShareButton";
import { ReportButton } from "@/components/ReportButton";
import { ContactLink, TrackView } from "@/components/Track";
import { WhatsAppIcon } from "@/components/icons";
import { Carousel } from "@/components/Carousel";
import { Gallery } from "@/components/Gallery";
import { Jaay } from "@/components/Jaay";

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const found = await getProduct(id);
  if (!found) return { title: "Produit introuvable", robots: { index: false } };
  const { product: p, vendor: v } = found;
  const title = `${p.name} — ${formatPrice(p.price)}`;
  const description = `${p.description || p.name} · Chez ${v.shopName}. Contacte sur WhatsApp, paie en main propre.`.slice(0, 200);
  const img = imageUrl(p.imagePath);
  return {
    title,
    description,
    alternates: { canonical: `/p/${p.id}` },
    openGraph: { title, description, url: `/p/${p.id}`, type: "website", images: img ? [{ url: img, alt: p.name }] : undefined },
    twitter: { card: img ? "summary_large_image" : "summary", title, description },
    robots: v.isDemo ? { index: false } : undefined,
  };
}

export default function ProductPage({ params }: PageProps<"/p/[id]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductView params={params} />
    </Suspense>
  );
}

async function ProductView({ params }: { params: PageProps<"/p/[id]">["params"] }) {
  const { id } = await params;
  const found = await getProduct(id);
  if (!found) notFound();
  const { product: p, vendor: v } = found;
  const [viewer, all, vendors] = await Promise.all([getViewer(), getProducts(), getVendors()]);
  const { follows, alerts } = await getMyFollowsAndAlerts(viewer);
  const now = await requestNow();
  const live = isLive(p, v, now);
  const byId = new Map(vendors.map((x) => [x.id, x]));
  const more = all.filter((x) => x.vendorId === v.id && x.id !== p.id);
  const similar = all.filter((x) => x.category === p.category && x.vendorId !== v.id);
  const cat = categoryOf(p.category);
  const unavailable = !p.available ? "Indisponible pour le moment" : !v.selling ? "La boutique est fermée aujourd'hui" : p.until && !live ? "Plus disponible aujourd'hui" : "Indisponible pour le moment";

  return (
    <div className="mx-auto max-w-7xl px-3 pb-28 pt-3 sm:px-4 sm:pb-6">
      <TrackView product={p.id} />
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-1 py-1 text-xs text-ink-soft">
        <Link href="/" className="hover:underline">
          Accueil
        </Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link href={`/recherche?cat=${cat.id}`} className="hover:underline">
          {cat.label}
        </Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="truncate text-ink" aria-current="page">
          {p.name}
        </span>
      </nav>

      {(v.status !== "approved" || p.hidden) && (
        <p className="mt-2 rounded-xl bg-[#fff4d6] px-4 py-2 text-sm text-[#5c3d00]">
          Aperçu : cette annonce n&apos;est pas visible par le public ({p.hidden ? "masquée par la modération" : "boutique en attente de validation"}).
        </p>
      )}

      <div className="box mt-2 grid gap-6 p-3 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_300px] lg:items-start">
        <Gallery paths={[p.imagePath, ...p.gallery].filter((x): x is string => Boolean(x))} name={p.name} dim={!live} />

        <div className="min-w-0">
          <Link href={`/v/${v.slug}`} className="link-draw text-sm font-semibold text-madd-dark">
            {v.shopName}
          </Link>
          {v.isDemo && <span className="ml-2 rounded bg-[#fff4d6] px-1.5 py-0.5 text-xs font-semibold text-[#5c3d00]">Démo</span>}
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{p.name}</h1>
          {p.contacts >= PUBLIC_COUNT_MIN && <p className="mt-2 text-sm text-ink-soft">{p.contacts} personnes l&apos;ont demandé sur WhatsApp</p>}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Price value={p.price} className="text-3xl" />
            {p.unit && <span className="text-ink-soft">{p.unit}</span>}
            <DiscountTag product={p} />
          </div>
          {p.oldPrice && p.oldPrice > p.price && (
            <p className="text-sm text-ink-soft">
              Prix habituel : <s>{formatPrice(p.oldPrice)}</s>
            </p>
          )}

          <hr className="my-5 border-line" />
          <h2 className="font-semibold">À propos</h2>
          <p className="mt-1 whitespace-pre-line leading-relaxed text-ink-soft">{p.description || "Le vendeur n'a pas encore ajouté de description."}</p>

          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-soft">Catégorie</dt>
            <dd>{cat.label}</dd>
            <dt className="text-ink-soft">Vendu par</dt>
            <dd>{[v.firstName, v.promo].filter(Boolean).join(", ")}</dd>
            {live && p.until && (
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
            <ol className="grid flex-1 grid-cols-3 gap-2 text-center text-xs text-ink-soft">
              <Step icon={<MessageCircle size={20} />} text="Tu écris au vendeur sur WhatsApp" />
              <Step icon={<Clock size={20} />} text="Vous fixez un lieu sur le campus" />
              <Step icon={<Handshake size={20} />} text="Tu vérifies, puis tu paies à la remise" />
            </ol>
          </div>
          <p className="mt-4 text-xs text-ink-soft">
            Conseil : retrouvez-vous dans un lieu fréquenté du campus, en journée. Ne paie jamais à l&apos;avance.{" "}
            <Link href="/conditions#securite" className="underline">
              Nos conseils de sécurité
            </Link>
          </p>
        </div>

        <aside className="h-fit rounded-xl border border-line p-4 lg:sticky lg:top-32" aria-label="Contacter le vendeur">
          <Price value={p.price} className="text-2xl" />
          <p className="mt-2 text-sm">
            {live ? <span className="font-semibold text-ok">Disponible maintenant</span> : <span className="font-semibold text-bad">{unavailable}</span>}
            {live && lowStock(p) && <span className="text-bad"> · plus que {p.stock}</span>}
          </p>
          {!live && p.waiting > 0 && (
            <p className="mt-1 text-sm text-ink-soft">
              {p.waiting} personne{p.waiting > 1 ? "s attendent" : " attend"} son retour
            </p>
          )}
          <div className="mt-4 hidden sm:block">
            <MainAction product={p} vendor={v} live={live} alerted={alerts.has(p.id)} />
          </div>
          <div className="mt-2">
            <ShareButton url={`/p/${p.id}`} title={`${p.name} sur ESP Market`} />
          </div>
          <hr className="my-4 border-line" />
          <Link href={`/v/${v.slug}`} className="group flex items-center gap-3 rounded-xl">
            <ShopLogo vendor={v} size={42} />
            <span className="min-w-0">
              <span className="block truncate font-semibold group-hover:text-madd-dark">{v.shopName}</span>
              <span className="block text-xs text-ink-soft">
                {v.followers} abonné{v.followers > 1 ? "s" : ""} · {v.selling ? "ouvert" : "fermé aujourd'hui"}
              </span>
            </span>
          </Link>
          <div className="mt-3">
            <FollowButton vendorId={v.id} following={follows.has(v.id)} />
          </div>
          <div className="mt-2 text-center">
            <ReportButton productId={p.id} label="Signaler cette annonce" />
          </div>
        </aside>
      </div>

      <Strip title={`Aussi chez ${v.shopName}`} items={more} byId={byId} now={now} />
      <Strip title="Dans la même catégorie" items={similar} byId={byId} now={now} />

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:hidden">
        <Price value={p.price} className="shrink-0 text-lg" />
        <div className="flex-1">
          <MainAction product={p} vendor={v} live={live} alerted={alerts.has(p.id)} short />
        </div>
      </div>
    </div>
  );
}

function MainAction({ product: p, vendor: v, live, alerted, short = false }: { product: Product; vendor: Vendor; live: boolean; alerted: boolean; short?: boolean }) {
  if (live)
    return (
      <ContactLink product={p.id} href={waLink(v, p)} className="btn btn-wa w-full py-3.5">
        <WhatsAppIcon size={20} /> {short ? "Contacter" : "Contacter sur WhatsApp"}
      </ContactLink>
    );
  return <AlertButton productId={p.id} active={alerted} className="w-full py-3.5" />;
}

function Step({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex flex-col items-center gap-1.5 rounded-xl bg-page px-2 py-3">
      <span className="text-navy" aria-hidden="true">
        {icon}
      </span>
      {text}
    </li>
  );
}

function Strip({ title, items, byId, now }: { title: string; items: Product[]; byId: Map<string, Vendor>; now: number }) {
  if (!items.length) return null;
  return (
    <section className="mt-10" aria-label={title}>
      <h2 className="mb-3 text-xl font-bold">{title}</h2>
      <Carousel label={title} className="grid auto-cols-[46%] grid-flow-col gap-3 pb-3 pt-1 sm:auto-cols-[calc((100%-3.75rem)/6)]">
        {items.slice(0, 12).map((x) => (
          <div key={x.id} className="grid snap-start">
            <ProductCard product={x} vendor={byId.get(x.vendorId)} now={now} />
          </div>
        ))}
      </Carousel>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-3 pb-28 pt-3 sm:px-4" aria-busy="true">
      <div className="h-4 w-48 rounded bg-white/70" />
      <div className="box mt-2 grid gap-6 p-3 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_300px]">
        <div className="skeleton aspect-square rounded-xl" />
        <div className="grid content-start gap-3">
          <div className="h-8 w-3/4 rounded bg-page" />
          <div className="h-10 w-40 rounded bg-page" />
          <div className="h-24 rounded bg-page" />
        </div>
        <div className="h-64 rounded-xl bg-page" />
      </div>
      <p className="sr-only">Chargement du produit…</p>
    </div>
  );
}
