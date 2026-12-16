"use client";

import { Jaay } from "@/components/Jaay";
import Link from "next/link";
import { useStore, actions } from "@/lib/store";
import { ProductCard, ShopLogo } from "@/components/ProductCard";
import type { Product } from "@/lib/types";

export default function FollowsPage() {
  const s = useStore();
  const back = s.products.filter((p) => s.inbox.includes(p.id));
  const waiting = s.products.filter((p) => s.alerts.includes(p.id) && !s.inbox.includes(p.id));
  const shops = s.vendors.filter((v) => s.follows.includes(v.id));

  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-4">
      <h1 className="px-1 py-2 text-xl font-semibold">Mes suivis</h1>

      {back.length > 0 && (
        <Grid title="De nouveau disponibles" items={back} onOpen={(id) => actions.dismissInbox(id)} />
      )}
      <Grid title="Produits attendus" items={waiting} empty="Sur un produit indisponible, appuie sur « Me prévenir »." />

      <section className="box mt-3">
        <h2 className="border-b border-line px-4 py-3 text-lg font-semibold">Boutiques suivies</h2>
        {shops.length ? (
          <ul className="divide-y divide-line">
            {shops.map((v) => (
              <li key={v.id}>
                <Link href={`/v/${v.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-page">
                  <ShopLogo vendor={v} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{v.shopName}</span>
                    <span className={`text-sm ${v.selling ? "text-ok" : "text-ink-soft"}`}>{v.selling ? "Ouvert" : "Fermé"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Suis une boutique pour la retrouver ici.</Empty>
        )}
      </section>
    </div>
  );
}

function Grid({ title, items, empty, onOpen }: { title: string; items: Product[]; empty?: string; onOpen?: (id: string) => void }) {
  return (
    <section className="box mt-3">
      <h2 className="border-b border-line px-4 py-3 text-lg font-semibold">{title}</h2>
      {items.length ? (
        <div className="grid grid-cols-2 gap-1 p-2 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((p) => (
            <div key={p.id} onClick={() => onOpen?.(p.id)}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      ) : (
        <Empty>{empty}</Empty>
      )}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 px-4 py-5">
      <Jaay pose="dodo" className="w-24 shrink-0 opacity-90" />
      <p className="text-sm text-ink-soft">{children}</p>
    </div>
  );
}
