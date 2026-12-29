"use client";

import { useParams } from "next/navigation";
import { isLive } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { BackButton } from "./BackButton";
import { ChatButton, ReplyTime } from "./Chat";
import { Cover } from "./Cover";
import { FollowButton } from "./FollowButton";
import { Jaay } from "./Jaay";
import { ProductGrid, ProductImage, Rating, ShopLogo } from "./ProductCard";
import { PayList } from "./Pay";
import { DeliveryLine, Missing } from "./ProductView";
import { ReportButton } from "./ReportButton";
import { Reviews } from "./Reviews";
import { ShareButton } from "./Share";

export function ShopView() {
  const { slug } = useParams<{ slug: string }>();
  const s = useStore();
  const v = s.vendors.find((x) => x.slug === slug);
  if (!v) return s.ready ? <Missing title="Cette boutique n'est pas en ligne." /> : <div className="min-h-[70vh]" />;

  const products = s.products.filter((p) => p.vendorId === v.id).sort((a, b) => Number(isLive(b, v)) - Number(isLive(a, v)) || Number(b.id === v.star) - Number(a.id === v.star) || b.orders - a.orders);
  const covers = products.flatMap((p) => p.images[0] ?? []).slice(0, 4);
  return (
    <div className="wrap pt-3">
      <BackButton />
      <div className="mt-3 flex aspect-[5/2] gap-1 overflow-hidden rounded-[18px] sm:aspect-auto sm:h-72" style={{ background: v.color }}>
        {v.cover ? <Cover src={v.cover} eager /> : covers.map((c) => <ProductImage key={c} src={c} className="h-full flex-1" />)}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-1 items-end gap-4">
          <span className="relative -mt-9 ml-3 shrink-0 rounded-[14px] border-4 border-paper bg-paper">
            <ShopLogo vendor={v} size={84} />
          </span>
          <div className="min-w-0 pt-3">
            <h1 className="text-2xl font-bold sm:text-3xl">{v.shopName}</h1>
            <p className="flex flex-wrap gap-x-3 text-sm text-ink-soft">
              <span>{[v.firstName, v.promo].filter(Boolean).join(", ")}</span>
              <Rating vendor={v} />
              {v.sales > 0 && <span>{v.sales} ventes</span>}
              {v.followers > 0 && (
                <span>
                  {v.followers} abonné{v.followers > 1 ? "s" : ""}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <FollowButton vendorId={v.id} className="flex-1" />
          {s.shop?.id !== v.id && <ChatButton shop={v.id} className="btn btn-ghost flex-1">Écrire</ChatButton>}
          <ShareButton title={v.shopName} />
        </div>
      </div>
      {v.reply && (
        <p className="mt-4 text-sm text-ink-soft">
          <ReplyTime minutes={v.reply} />
        </p>
      )}
      {v.bio && <p className="mt-4 max-w-2xl">{v.bio}</p>}
      <PayList pay={v.pay} className="mt-4" />
      <div className="max-w-2xl">
        <DeliveryLine vendor={v} />
      </div>

      {!v.selling && (
        <div className="mt-5 flex items-center gap-4 rounded-[14px] bg-page p-4">
          <Jaay pose="dodo" className="w-28 shrink-0" />
          <p>
            <span className="font-semibold">{v.firstName} ne vend pas en ce moment.</span>
            <span className="block text-sm text-ink-soft">Suis la boutique, tu verras ici quand elle rouvre.</span>
          </p>
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-4 text-xl font-bold">En vente</h2>
        {products.length ? <ProductGrid items={products} star={v.star} /> : <p className="text-ink-soft">Rien pour l&apos;instant.</p>}
      </section>
      <Reviews vendor={v} />
      <div className="mt-8">
        <ReportButton shopId={v.id} />
      </div>
    </div>
  );
}
