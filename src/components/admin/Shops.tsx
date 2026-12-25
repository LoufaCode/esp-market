"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Mail, Phone, Search, UserRound } from "lucide-react";
import { ago, formatPhone, normalize } from "@/lib/catalog";
import type { AdminState } from "@/lib/types";
import { ShopLogo } from "@/components/ProductCard";
import { type Data, Suspend, WhatsApp, download, plural } from "./Kit";

type Shop = AdminState["shops"][number];

/** Qui est derrière la boutique. L'admin est le seul à le voir : la base refuse ces lignes à tous les autres. */
export function Owner({ d, shop }: { d: Data; shop: Shop }) {
  const o = d.p?.owners[shop.id];
  return (
    <ul className="mt-2 grid gap-1 text-sm">
      {o && (
        <li className="flex items-center gap-2">
          <UserRound size={16} className="shrink-0 text-ink-soft" />
          <span className="min-w-0 break-words">
            <b>{o.name || shop.firstName}</b>
            {!o.declared && <span className="text-ink-soft"> (nom de son compte Google)</span>}
          </span>
        </li>
      )}
      <li className="flex items-center gap-2">
        <Phone size={16} className="shrink-0 text-ink-soft" />
        <a href={`tel:+${shop.whatsapp}`} className="font-semibold underline-offset-2 hover:underline">
          {formatPhone(shop.whatsapp)}
        </a>
      </li>
      {o?.email && (
        <li className="flex items-center gap-2">
          <Mail size={16} className="shrink-0 text-ink-soft" />
          <a href={`mailto:${o.email}`} className="min-w-0 truncate underline-offset-2 hover:underline">
            {o.email}
          </a>
        </li>
      )}
    </ul>
  );
}

const FILTERS = {
  toutes: ["Toutes", () => true],
  ligne: ["En ligne", (s: Shop) => s.status === "active"],
  vides: ["Sans produit", (s: Shop) => s.status === "active" && !s.products],
  suspendues: ["Suspendues", (s: Shop) => s.status === "suspended"],
} as const;

export function Shops({ d }: { d: Data }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<keyof typeof FILTERS>("toutes");
  const all = d.a.shops.filter((s) => s.status !== "pending");
  const words = normalize(q);
  const text = (s: Shop) => normalize([s.shopName, s.firstName, s.promo, s.whatsapp, formatPhone(s.whatsapp), d.p?.owners[s.id]?.name, d.p?.owners[s.id]?.email].filter(Boolean).join(" "));
  const shown = all.filter((s) => FILTERS[f][1](s) && text(s).includes(words));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="field flex min-w-0 flex-1 basis-64 items-center gap-2 !py-0">
          <Search size={18} className="shrink-0 text-ink-soft" />
          <input className="min-w-0 flex-1 bg-transparent py-2.5 outline-none" aria-label="Chercher une boutique" placeholder="Nom, personne, numéro, e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button
          className="btn btn-ghost"
          onClick={() =>
            download("boutiques-esp-market.csv", [
              ["Boutique", "Personne", "Classe", "WhatsApp", "E-mail", "État", "Produits", "Ventes", "Abonnés", "Note"],
              ...all.map((s) => [s.shopName, d.p?.owners[s.id]?.name || s.firstName, s.promo, formatPhone(s.whatsapp), d.p?.owners[s.id]?.email ?? "", s.status === "active" ? "En ligne" : "Suspendue", s.products, s.sales, s.followers, s.rating ?? ""]),
            ])
          }
        >
          <Download size={18} /> Excel
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((k) => (
          <button key={k} aria-pressed={f === k} onClick={() => setF(k)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${f === k ? "bg-madd text-navy" : "bg-page hover:bg-line"}`}>
            {FILTERS[k][0]} {all.filter(FILTERS[k][1]).length}
          </button>
        ))}
      </div>
      {!shown.length && <p className="mt-6 text-ink-soft">Aucune boutique ici.</p>}
      <ul className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {shown.map((s) => (
          <li key={s.id} className="panel flex min-w-0 flex-col overflow-hidden">
            <div className="h-2.5" style={{ background: s.color }} />
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center gap-3">
                <ShopLogo vendor={s} size={52} />
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">
                    {s.status === "active" ? (
                      <Link href={`/v/${s.slug}`} className="hover:underline">
                        {s.shopName}
                      </Link>
                    ) : (
                      s.shopName
                    )}
                  </p>
                  <p className="truncate text-sm text-ink-soft">
                    {s.promo && `${s.promo}, `}ouverte {ago(s.createdAt, d.at)}
                  </p>
                </div>
              </div>
              {s.status === "suspended" && <p className="mt-3 rounded-lg bg-page p-2.5 text-sm font-semibold text-bad">Suspendue : {s.reason}</p>}
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                {[
                  [s.products, "Produits"],
                  [s.sales, "Ventes"],
                  [s.rating === null ? "–" : Number(s.rating).toLocaleString("fr-FR"), "Note"],
                ].map(([n, label]) => (
                  <div key={label} className="flex flex-col-reverse rounded-xl bg-page py-2">
                    <dt className="text-ink-soft">{label}</dt>
                    <dd className={`text-xl font-bold ${label === "Produits" && !n && s.status === "active" ? "text-bad" : ""}`}>{n}</dd>
                  </div>
                ))}
              </dl>
              <Owner d={d} shop={s} />
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                <WhatsApp phone={s.whatsapp} text={`Salut ${s.firstName}, ici ESP Market, à propos de ta boutique ${s.shopName}.`} />
                {s.status === "active" ? (
                  <Suspend d={d} id={s.id} name={s.shopName} label="Suspendre" />
                ) : (
                  <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_shop", { p_shop: s.id, p_status: "active" })}>
                    Remettre en ligne
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {!!shown.length && <p className="mt-4 text-sm text-ink-soft">{plural(shown.length, "boutique")}. Le nom, le numéro et l&apos;e-mail ne sont visibles que par toi : ne les partage pas.</p>}
    </div>
  );
}
