"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { CATEGORIES, formatPrice } from "@/lib/catalog";
import { DayBars, HourBars, Ranking } from "@/components/Chart";
import { type Data, download, num } from "./Kit";

const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)} %` : "–");

export function Numbers({ d }: { d: Data }) {
  const { m, p, a } = d;
  const [span, setSpan] = useState(30);
  if (!m) return <p>Les chiffres n&apos;ont pas pu être lus. Recharge la page.</p>;
  const days = m.days.slice(-span);
  const of = (k: "visits" | "users" | "orders" | "revenue") => days.map((x) => ({ day: x.day, value: x[k] }));
  const closed = m.statuses.done + m.statuses.declined + m.statuses.cancelled;
  const steps: [string, number][] = p ? [["Visitent le site", p.funnel.visits], ["Ouvrent un produit", p.funnel.looked], ["Commandent", p.funnel.ordered], ["Reçoivent leur commande", p.funnel.done]] : [];
  // L'étape où l'on perd le plus de monde.
  const leak = steps.slice(1).map(([, n], i) => ({ i: i + 1, kept: steps[i][1] ? n / steps[i][1] : 1 })).sort((x, y) => x.kept - y.kept)[0];
  const facts: [string, string, string][] = [
    ["Clients revenus acheter", share(m.again, m.buyers), `${m.again} sur ${m.buyers} clients servis`],
    ["Commandes qui aboutissent", share(m.statuses.done, closed), `${m.statuses.declined} refusées, ${m.statuses.cancelled} annulées`],
    ["Commandes apportées", share(m.delivered, m.statuses.done), `${m.delivered} sur ${m.statuses.done} remises`],
    ["Comptes au total", num(a.stats.users), "depuis le début"],
  ];
  return (
    <div className="grid gap-8">
      {steps.length > 0 && steps[0][1] > 0 && (
        <section className="tone-peach rounded-[18px] p-5 sm:p-7">
          <h2 className="display text-2xl sm:text-3xl">Du visiteur au client, sur 30 jours</h2>
          <ol className="mt-4 grid gap-3">
            {steps.map(([label, n], i) => (
              <li key={label} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[13rem_1fr]">
                <span className="font-semibold">{label}</span>
                <span className="flex items-center gap-3">
                  <span className="h-8 rounded-r-[4px] bg-madd" style={{ width: `max(4px, ${Math.min(100, (n / Math.max(1, steps[0][1])) * 100) * 0.7}%)` }} />
                  <b className="text-xl">{num(n)}</b>
                  {i > 0 && n <= steps[i - 1][1] && <span className="text-sm">{share(n, steps[i - 1][1])} de l&apos;étape d&apos;avant</span>}
                </span>
              </li>
            ))}
          </ol>
          {leak && leak.kept < 0.9 && (
            <p className="mt-4 font-semibold">
              On perd le plus de monde ici : « {steps[leak.i][0]} ». {["", "Il faut des produits qui donnent envie dès l'accueil.", "Regarde les photos, les prix et les avis des produits les plus vus.", "Relance les vendeurs qui ne répondent pas."][leak.i]}
            </p>
          )}
        </section>
      )}

      <section>
        <h2 className="title">Ce qui compte, sur 30 jours</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {facts.map(([label, value, note], i) => (
            <div key={label} className={`flex flex-col rounded-[14px] p-4 ${i ? "panel" : "bg-navy text-white"}`}>
              <dt className="text-sm font-medium">{label}</dt>
              <dd className="display mt-1 text-3xl sm:text-4xl">{value}</dd>
              <dd className={`mt-auto pt-1 text-sm ${i ? "text-ink-soft" : ""}`}>{note}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-ink-soft">Le premier est le plus important : il dit si les gens reviennent.</p>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="title">Jour par jour</h2>
          <div className="flex flex-wrap gap-2">
            {[7, 14, 30].map((n) => (
              <button key={n} aria-pressed={span === n} onClick={() => setSpan(n)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${span === n ? "bg-madd text-navy" : "bg-page hover:bg-line"}`}>
                {n} jours
              </button>
            ))}
            <button className="btn btn-ghost btn-sm" onClick={() => download("chiffres-esp-market.csv", [["Jour", "Visites", "Nouveaux comptes", "Commandes", "Argent échangé (FCFA)"], ...days.map((x) => [x.day, x.visits, x.users, x.orders, x.revenue])])}>
              <Download size={16} /> Excel
            </button>
          </div>
        </div>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <DayBars title="Visites (une par personne et par jour)" days={of("visits")} />
          <DayBars title="Commandes" days={of("orders")} />
          <DayBars title="Argent échangé entre étudiants" days={of("revenue")} unit="FCFA" />
          <DayBars title="Nouveaux comptes" days={of("users")} />
        </div>
      </section>

      <section>
        <h2 className="title">Qui vend, quoi, et quand</h2>
        <div className="mt-3 grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {p && <HourBars hours={p.hours} />}
          {p && <Ranking title="Produits les plus regardés" empty="Pas encore de visite." items={p.looks.map((x) => ({ name: x.name, n: x.views, note: x.orders ? `${x.orders} commande${x.orders > 1 ? "s" : ""}` : "jamais commandé" }))} />}
          <Ranking title="Produits les plus vendus" items={m.products} />
          <Ranking title="Boutiques, par commandes remises" items={m.shops.map((x) => ({ name: x.name, n: x.n, note: formatPrice(x.revenue) }))} />
          <Ranking title="Rayons, par commandes" items={m.categories.map((x) => ({ name: CATEGORIES.find((c) => c.id === x.name)?.label ?? x.name, n: x.n }))} />
        </div>
      </section>
    </div>
  );
}
