import { requestNow } from "@/lib/server/now";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getMyFollowsAndAlerts, getNotifications, getProductsByIds, getVendors, getVendorsByIds, getViewer } from "@/lib/data";
import { ProductCard, ShopLogo } from "@/components/ProductCard";
import { MarkRead } from "@/components/MarkRead";
import { Jaay } from "@/components/Jaay";

export const metadata: Metadata = { title: "Mes suivis", robots: { index: false } };

export default function FollowsPage() {
  return (
    <div className="mx-auto max-w-7xl px-2 py-3 sm:px-4">
      <h1 className="px-1 py-2 text-xl font-semibold">Mes suivis</h1>
      <Suspense fallback={<div className="skeleton h-48 rounded-2xl" aria-busy="true" />}>
        <Body />
      </Suspense>
    </div>
  );
}

async function Body() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="box flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-left">
        <Jaay pose="dodo" className="w-28 shrink-0" alt="" />
        <div>
          <p className="font-semibold">Suis tes boutiques préférées et sois prévenu quand un produit revient.</p>
          <p className="mt-1 text-sm text-ink-soft">Connecte-toi avec ton e-mail (un code, pas de mot de passe) : tes suivis te suivent sur tous tes appareils.</p>
          <Link href="/connexion?next=/suivis" className="btn btn-madd mt-4">
            Me connecter
          </Link>
        </div>
      </div>
    );
  }
  const [notifications, { follows, alerts }] = await Promise.all([getNotifications(viewer), getMyFollowsAndAlerts(viewer)]);
  const back = notifications.filter((n) => n.kind === "back_in_stock" && n.productId);
  const others = notifications.filter((n) => n.kind !== "back_in_stock");
  const [backProducts, waitingProducts, allVendors] = await Promise.all([getProductsByIds(back.map((n) => n.productId!)), getProductsByIds([...alerts]), getVendors()]);
  const vendors = await getVendorsByIds([...backProducts, ...waitingProducts].map((p) => p.vendorId));
  const shops = allVendors.filter((v) => follows.has(v.id));
  const now = await requestNow();
  const unread = notifications.some((n) => !n.read);

  return (
    <>
      {unread && <MarkRead />}
      {others.length > 0 && (
        <section className="box mt-3" aria-labelledby="notifs">
          <h2 id="notifs" className="border-b border-line px-4 py-3 text-lg font-semibold">
            Messages de l&apos;équipe
          </h2>
          <ul className="divide-y divide-line">
            {others.map((n) => (
              <li key={n.id} className={`px-4 py-3 text-sm ${n.read ? "text-ink-soft" : "font-medium"}`}>
                {n.message}
              </li>
            ))}
          </ul>
        </section>
      )}
      {backProducts.length > 0 && (
        <Grid title="De nouveau disponibles">
          {backProducts.map((p) => (
            <ProductCard key={p.id} product={p} vendor={vendors.get(p.vendorId)} now={now} />
          ))}
        </Grid>
      )}
      <Grid title="Produits attendus" empty="Sur un produit indisponible, appuie sur « Me prévenir ».">
        {waitingProducts.map((p) => (
          <ProductCard key={p.id} product={p} vendor={vendors.get(p.vendorId)} now={now} />
        ))}
      </Grid>
      <section className="box mt-3" aria-labelledby="boutiques-suivies">
        <h2 id="boutiques-suivies" className="border-b border-line px-4 py-3 text-lg font-semibold">
          Boutiques suivies
        </h2>
        {shops.length ? (
          <ul className="divide-y divide-line">
            {shops.map((v) => (
              <li key={v.id}>
                <Link href={`/v/${v.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-page">
                  <ShopLogo vendor={v} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{v.shopName}</span>
                    <span className={`text-sm ${v.selling ? "text-ok" : "text-ink-soft"}`}>{v.selling ? "Ouvert" : "Fermé aujourd'hui"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-5 text-sm text-ink-soft">Suis une boutique pour la retrouver ici.</p>
        )}
      </section>
    </>
  );
}

function Grid({ title, empty, children }: { title: string; empty?: string; children: React.ReactNode[] }) {
  return (
    <section className="box mt-3" aria-label={title}>
      <h2 className="border-b border-line px-4 py-3 text-lg font-semibold">{title}</h2>
      {children.length ? <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-4 lg:grid-cols-6">{children}</div> : <p className="px-4 py-5 text-sm text-ink-soft">{empty}</p>}
    </section>
  );
}
