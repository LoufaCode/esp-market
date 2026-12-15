"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { isLive, waLink } from "@/lib/catalog";
import { followersOf, useStore } from "@/lib/store";
import { ProductCard, ShopLogo } from "@/components/ProductCard";
import { FollowButton } from "@/components/FollowButton";
import { WhatsAppIcon } from "@/components/icons";

export default function ShopPage() {
  return (
    <Suspense>
      <ShopView />
    </Suspense>
  );
}

function ShopView() {
  const { slug } = useParams<{ slug: string }>();
  const s = useStore();
  const v = s.vendors.find((x) => x.slug === slug);
  const [copied, setCopied] = useState(false);

  if (!v) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Cette boutique n&apos;existe pas.</h1>
        <Link href="/" className="btn btn-madd mt-6">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  const products = s.products
    .filter((p) => p.vendorId === v.id)
    .sort((a, b) => Number(isLive(b, v)) - Number(isLive(a, v)) || b.orders - a.orders);
  const cover = products[0]?.image;

  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-4">
      <div className="box overflow-hidden">
        <div className="relative h-32 sm:h-52" style={{ background: v.color }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cover && <img src={cover} alt="" className="h-full w-full object-cover opacity-60 mix-blend-multiply" />}
        </div>
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
          <div className="-mt-14 rounded-2xl bg-white p-1 sm:-mt-16">
            <ShopLogo vendor={v} size={80} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold">{v.shopName}</h1>
            <p className="text-sm text-ink-soft">
              {v.firstName} · {v.promo} · {followersOf(s, v)} abonnés ·{" "}
              <span className={v.selling ? "text-ok" : ""}>{v.selling ? "Ouvert" : "Fermé aujourd'hui"}</span>
            </p>
            <p className="mt-1 text-sm">{v.bio}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="w-48">
              <FollowButton vendorId={v.id} />
            </div>
            <a href={waLink(v)} target="_blank" rel="noreferrer" className="btn btn-wa">
              <WhatsAppIcon size={18} /> Écrire
            </a>
            <button
              className="btn btn-plain"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Lien copié" : "Partager"}
            </button>
          </div>
        </div>
      </div>

      <section className="box mt-3">
        <h2 className="border-b border-line px-4 py-3 text-lg font-semibold">
          Produits <span className="text-ink-soft">({products.length})</span>
        </h2>
        <div className="grid grid-cols-2 gap-1 p-2 sm:grid-cols-4 lg:grid-cols-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
