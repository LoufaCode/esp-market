import { requestNow } from "@/lib/server/now";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLive, waLink } from "@/lib/catalog";
import { getMyFollowsAndAlerts, getVendorBySlug, getViewer } from "@/lib/data";
import { imageUrl } from "@/lib/images";
import { ProductCard, ProductImage, ShopLogo } from "@/components/ProductCard";
import { FollowButton } from "@/components/FollowButton";
import { ShareButton } from "@/components/ShareButton";
import { ReportButton } from "@/components/ReportButton";
import { WhatsAppIcon } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/v/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = await getVendorBySlug(slug);
  if (!found) return { title: "Boutique introuvable", robots: { index: false } };
  const { vendor: v, products } = found;
  const title = `${v.shopName} sur ESP Market`;
  const description = (v.bio || `La boutique de ${v.firstName} sur le campus.`).slice(0, 200);
  const img = imageUrl(products.find((p) => p.imagePath)?.imagePath);
  return {
    title,
    description,
    alternates: { canonical: `/v/${v.slug}` },
    openGraph: { title, description, url: `/v/${v.slug}`, images: img ? [{ url: img }] : undefined },
    robots: v.isDemo || v.status !== "approved" ? { index: false } : undefined,
  };
}

export default function ShopPage({ params }: PageProps<"/v/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl px-4 py-3" aria-busy="true"><div className="skeleton h-52 rounded-2xl" /></div>}>
      <ShopView params={params} />
    </Suspense>
  );
}

async function ShopView({ params }: { params: PageProps<"/v/[slug]">["params"] }) {
  const { slug } = await params;
  const found = await getVendorBySlug(slug);
  if (!found) notFound();
  const { vendor: v } = found;
  const viewer = await getViewer();
  const { follows } = await getMyFollowsAndAlerts(viewer);
  const now = await requestNow();
  const products = [...found.products].sort((a, b) => Number(isLive(b, v, now)) - Number(isLive(a, v, now)));
  const cover = products.find((p) => p.imagePath)?.imagePath ?? null;

  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-4">
      {v.status !== "approved" && (
        <p className="mb-2 rounded-xl bg-[#fff4d6] px-4 py-2 text-sm text-[#5c3d00]">Aperçu : ta boutique n&apos;est pas encore visible par le public.</p>
      )}
      <div className="box overflow-hidden">
        <div className="relative h-32 sm:h-52" style={{ background: v.color }}>
          {cover && <ProductImage path={cover} name="" sizes="100vw" className="h-full w-full opacity-50 mix-blend-multiply" />}
        </div>
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
          <div className="-mt-14 w-fit rounded-2xl bg-white p-1 sm:-mt-16">
            <ShopLogo vendor={v} size={80} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold">
              {v.shopName}
              {v.isDemo && <span className="ml-2 align-middle rounded bg-[#fff4d6] px-1.5 py-0.5 text-xs font-semibold text-[#5c3d00]">Démo</span>}
            </h1>
            <p className="text-sm text-ink-soft">
              {[v.firstName, v.promo].filter(Boolean).join(" · ")} · {v.followers} abonné{v.followers > 1 ? "s" : ""} ·{" "}
              <span className={v.selling ? "text-ok" : ""}>{v.selling ? "Ouvert" : "Fermé aujourd'hui"}</span>
            </p>
            {v.bio && <p className="mt-1 text-sm">{v.bio}</p>}
          </div>
          <div className="grid gap-2 sm:flex sm:flex-wrap">
            <div className="sm:w-48">
              <FollowButton vendorId={v.id} following={follows.has(v.id)} />
            </div>
            <a href={waLink(v)} target="_blank" rel="noreferrer" className="btn btn-wa">
              <WhatsAppIcon size={18} /> Écrire
            </a>
            <ShareButton url={`/v/${v.slug}`} title={`${v.shopName} sur ESP Market`} className="btn btn-plain" />
          </div>
        </div>
      </div>

      <section className="box mt-3" aria-labelledby="produits">
        <h2 id="produits" className="border-b border-line px-4 py-3 text-lg font-semibold">
          Produits <span className="text-ink-soft">({products.length})</span>
        </h2>
        {products.length ? (
          <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-4 lg:grid-cols-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} vendor={v} now={now} />
            ))}
          </div>
        ) : (
          <p className="px-4 py-6 text-sm text-ink-soft">Pas encore de produit en vente.</p>
        )}
      </section>
      <div className="mt-2 text-center">
        <ReportButton vendorId={v.id} label="Signaler cette boutique" />
      </div>
    </div>
  );
}
