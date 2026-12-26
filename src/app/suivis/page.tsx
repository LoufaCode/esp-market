"use client";

import Link from "next/link";
import { ago } from "@/lib/catalog";
import { actions, useStore } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { Jaay } from "@/components/Jaay";
import { ProductGrid, ShopLogo } from "@/components/ProductCard";

export default function FollowsPage() {
  return <Gate why="Connecte-toi pour retrouver tes boutiques et tes alertes.">{() => <Follows />}</Gate>;
}

function Follows() {
  const s = useStore();
  const waiting = s.products.filter((p) => s.alerts.includes(p.id));
  const liked = s.products.filter((p) => s.likes.includes(p.id));
  const shops = s.vendors.filter((v) => s.follows.includes(v.id));
  if (!s.notices.length && !waiting.length && !shops.length && !liked.length)
    return (
      <div className="wrap flex flex-col items-center py-14 text-center">
        <Jaay pose="dodo" className="w-52" />
        <h1 className="mt-6 text-2xl font-bold">Rien de neuf pour l&apos;instant.</h1>
        <p className="mt-2 max-w-sm text-ink-soft">Mets un cœur sur un produit, suis une boutique ou demande à être prévenu du retour d&apos;un produit : tout arrive ici.</p>
        <Link href="/recherche" className="btn btn-madd mt-5">
          Voir le catalogue
        </Link>
      </div>
    );
  return (
    <div className="wrap pt-5">
      <h1 className="text-2xl font-bold sm:text-3xl">Mes suivis</h1>
      <div className="mt-5 grid gap-10 lg:grid-cols-[1fr_300px]">
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">Nouvelles</h2>
            {s.notices.some((n) => !n.read) && (
              <button className="more" onClick={() => actions.read()}>
                Tout marquer comme lu
              </button>
            )}
          </div>
          {s.notices.length ? (
            <ul className="mt-2 divide-y divide-line">
              {s.notices.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} onClick={() => actions.read(n.id)} className="flex justify-between gap-4 py-3 hover:underline">
                    <span className={n.read ? "text-ink-soft" : "font-semibold"}>{n.title}</span>
                    <span className="shrink-0 text-sm text-ink-soft">{ago(n.createdAt, s.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-ink-soft">Rien de neuf.</p>
          )}
        </section>
        <section>
          <h2 className="text-lg font-bold">Boutiques suivies</h2>
          <ul className="mt-3 grid gap-3">
            {shops.map((v) => (
              <li key={v.id}>
                <Link href={`/v/${v.slug}`} className="group flex items-center gap-3">
                  <ShopLogo vendor={v} size={44} />
                  <span className="text-sm">
                    <span className="block font-medium group-hover:underline">{v.shopName}</span>
                    <span className={v.selling ? "text-ok" : "text-ink-soft"}>{v.selling ? "Ouvert" : "Fermé"}</span>
                  </span>
                </Link>
              </li>
            ))}
            {!shops.length && <li className="text-sm text-ink-soft">Aucune pour l&apos;instant.</li>}
          </ul>
        </section>
      </div>
      {liked.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Ce que tu aimes</h2>
          <ProductGrid items={liked} />
        </section>
      )}
      {waiting.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">Tu attends leur retour</h2>
          <ProductGrid items={waiting} />
        </section>
      )}
    </div>
  );
}
