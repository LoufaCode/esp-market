"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { rpc } from "@/lib/backend";
import { ago, formatPhone, formatPrice, wa } from "@/lib/catalog";
import { act, useStore } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { ShopLogo } from "@/components/ProductCard";
import type { AdminState } from "@/lib/types";

export default function AdminPage() {
  return <Gate why="Connecte-toi avec le compte administrateur.">{(u) => (u.admin ? <Admin /> : <p className="wrap py-16 text-center">Cette page est réservée à l&apos;administration.</p>)}</Gate>;
}

const ask = (q: string) => prompt(`${q}\nLe vendeur verra cette raison.`)?.trim().slice(0, 200) || null;

function Admin() {
  const { at, wishes } = useStore();
  const [a, setA] = useState<AdminState | null>(null);
  const load = useCallback(() => rpc<AdminState>("admin_state").then(setA, () => {}), []);
  useEffect(() => {
    void load();
  }, [load]);
  const run = async (fn: string, args: Record<string, unknown>) => {
    await act(fn, args);
    await load();
  };
  if (!a) return <div className="min-h-[70vh]" />;

  const st = a.stats;
  const pending = a.shops.filter((s) => s.status === "pending");
  const changes = a.shops.filter((s) => s.change);
  const todo = pending.length + changes.length + a.reports.length;
  const back = st.previous ? `${Math.round((st.returning / st.previous) * 100)} %` : "pas encore";

  return (
    <div className="wrap pt-5">
      <h1 className="text-2xl font-bold sm:text-3xl">Administration</h1>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_300px]">
        <div className="grid min-w-0 content-start gap-10">
          <section>
            <h2 className="text-xl font-bold">À traiter</h2>
            {!todo && <p className="mt-2 text-ink-soft">Rien en attente.</p>}
            <ul className="divide-y divide-line">
              {pending.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 py-4">
                  <ShopLogo vendor={s} size={44} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="text-base font-semibold">{s.shopName} veut ouvrir</p>
                    <p className="text-ink-soft">{[s.firstName, s.promo, formatPhone(s.whatsapp), `${s.products} produit${s.products > 1 ? "s" : ""}`].filter(Boolean).join(", ")}</p>
                    {s.bio && <p>{s.bio}</p>}
                  </div>
                  <a className="btn btn-ghost btn-sm" href={wa(s.whatsapp, `Bonjour ${s.firstName}, je valide ta boutique ${s.shopName} sur ESP Market.`)} target="_blank" rel="noreferrer">
                    Vérifier le numéro
                  </a>
                  <button className="btn btn-madd btn-sm" onClick={() => run("admin_shop", { p_shop: s.id, p_status: "active" })}>
                    Valider
                  </button>
                  <Suspend run={run} id={s.id} label="Refuser" />
                </li>
              ))}
              {changes.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                  <p className="flex-1">
                    <span className="block text-base font-semibold">{s.shopName} demande un changement</span>
                    {s.shopName}, {formatPhone(s.whatsapp)} devient {s.change!.shopName}, {formatPhone(s.change!.whatsapp)}
                  </p>
                  <button className="btn btn-madd btn-sm" onClick={() => run("admin_change", { p_shop: s.id, p_accept: true })}>
                    Accepter
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => run("admin_change", { p_shop: s.id, p_accept: false })}>
                    Refuser
                  </button>
                </li>
              ))}
              {a.reports.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                  <p className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">Signalement : {r.reason}</span>
                    {r.productId ? <Link className="underline" href={`/p/${r.productId}`}>{r.productName}</Link> : "Toute la boutique"}, {r.shopName}, {ago(r.createdAt, at)}
                    {r.details && <span className="block">« {r.details} »</span>}
                  </p>
                  {r.productId && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        const why = ask("Pourquoi masquer ce produit ?");
                        if (why) void run("admin_product", { p_product: r.productId, p_hidden: true, p_reason: why });
                      }}
                    >
                      Masquer le produit
                    </button>
                  )}
                  <button className="btn btn-navy btn-sm" onClick={() => run("admin_close_report", { p_report: r.id })}>
                    Classer
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold">Boutiques</h2>
            <ul className="mt-1 divide-y divide-line text-sm">
              {a.shops
                .filter((s) => s.status !== "pending")
                .map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <ShopLogo vendor={s} size={36} />
                    <p className="min-w-0 flex-1">
                      <Link href={`/v/${s.slug}`} className="font-semibold hover:underline">
                        {s.shopName}
                      </Link>
                      <span className="block text-ink-soft">
                        {s.status === "suspended" ? `Suspendue : ${s.reason}` : `${s.products} produit${s.products > 1 ? "s" : ""}, ${s.sales} vente${s.sales > 1 ? "s" : ""}${s.ratings ? `, ${Number(s.rating).toLocaleString("fr-FR")} sur 5` : ""}`}
                      </span>
                    </p>
                    {s.status === "active" ? (
                      <Suspend run={run} id={s.id} label="Suspendre" />
                    ) : (
                      <button className="btn btn-ghost btn-sm" onClick={() => run("admin_shop", { p_shop: s.id, p_status: "active" })}>
                        Remettre en ligne
                      </button>
                    )}
                  </li>
                ))}
            </ul>
          </section>

          {a.hidden.length > 0 && (
            <section>
              <h2 className="text-xl font-bold">Produits masqués</h2>
              <ul className="mt-1 divide-y divide-line text-sm">
                {a.hidden.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <p className="flex-1">
                      <span className="font-semibold">{p.name}</span>, {p.shopName} <span className="block text-ink-soft">{p.reason}</span>
                    </p>
                    <button className="btn btn-ghost btn-sm" onClick={() => run("admin_product", { p_product: p.id, p_hidden: false })}>
                      Remettre
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="grid content-start gap-8 text-sm">
          <section>
            <h2 className="text-base font-bold">7 derniers jours</h2>
            <dl className="mt-2 divide-y divide-line [&_dd]:font-semibold [&_div]:flex [&_div]:justify-between [&_div]:gap-4 [&_div]:py-2">
              {Object.entries({
                "Visiteurs (qui ont dit oui)": st.visitors,
                "Visiteurs déjà venus la semaine d'avant": back,
                Acheteurs: st.buyers,
                Commandes: st.orders,
                "Remises aux clients": st.done,
                "Refusées ou annulées": st.lost,
                "Argent échangé": formatPrice(st.revenue),
                "Comptes au total": st.users,
              }).map(([k, x]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd className="shrink-0">{x}</dd>
                </div>
              ))}
            </dl>
          </section>
          {wishes.length > 0 && (
            <section>
              <h2 className="text-base font-bold">Demandes du campus</h2>
              <ul className="mt-2 divide-y divide-line">
                {wishes.map((w) => (
                  <li key={w.id} className="flex justify-between gap-3 py-2">
                    <span>
                      {w.text} ({w.count})
                    </span>
                    <button className="text-ink-soft underline" onClick={() => run("admin_hide_wish", { p_wish: w.id })}>
                      Masquer
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {a.log.length > 0 && (
            <section>
              <h2 className="text-base font-bold">Historique</h2>
              <ul className="mt-2 grid gap-1.5 text-ink-soft">
                {a.log.slice(0, 10).map((l) => (
                  <li key={l.id}>
                    {l.action} : {l.target}, {ago(l.createdAt, at)}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function Suspend({ run, id, label }: { run: (fn: string, args: Record<string, unknown>) => Promise<void>; id: string; label: string }) {
  return (
    <button
      className="btn btn-sm text-bad hover:underline"
      onClick={() => {
        const why = ask(`${label} cette boutique : pourquoi ?`);
        if (why) void run("admin_shop", { p_shop: id, p_status: "suspended", p_reason: why });
      }}
    >
      {label}
    </button>
  );
}
