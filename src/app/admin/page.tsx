"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { rpc } from "@/lib/backend";
import { CATEGORIES, FEEDBACK, ago, formatPhone, formatPrice, wa } from "@/lib/catalog";
import { act, useStore } from "@/lib/store";
import { ChatPhoto } from "@/components/Chat";
import { Gate } from "@/components/Gate";
import { DayBars, Ranking } from "@/components/Chart";
import { ShopLogo } from "@/components/ProductCard";
import { Stars } from "@/components/Reviews";
import type { AdminAbuse, AdminState, AdminStats, ReportedThread } from "@/lib/types";

export default function AdminPage() {
  return <Gate why="Connecte-toi avec le compte administrateur.">{(u) => (u.admin ? <Admin /> : <p className="wrap py-16 text-center">Cette page est réservée à l&apos;administration.</p>)}</Gate>;
}

const ask = (q: string) => prompt(`${q}\nLe vendeur verra cette raison.`)?.trim().slice(0, 200) || null;

type Tab = "traiter" | "chiffres" | "clients" | "avis" | "boutiques";

function Admin() {
  const { at, wishes } = useStore();
  const [a, setA] = useState<AdminState | null>(null);
  const [m, setM] = useState<AdminStats | null>(null);
  const [x, setX] = useState<AdminAbuse | null>(null);
  const [talks, setTalks] = useState<ReportedThread[]>([]);
  const [tab, setTab] = useState<Tab>("traiter");
  const load = useCallback(() => Promise.all([rpc<AdminState>("admin_state").then(setA, () => {}), rpc<AdminStats>("admin_stats").then(setM, () => {}), rpc<AdminAbuse>("admin_abuse").then(setX, () => {}), rpc<ReportedThread[]>("admin_threads").then(setTalks, () => {})]), []);
  useEffect(() => {
    void load();
  }, [load]);
  const run = async (fn: string, args: Record<string, unknown>) => {
    await act(fn, args);
    await load();
  };
  if (!a) return <div className="min-h-[70vh]" />;

  const pending = a.shops.filter((s) => s.status === "pending");
  const changes = a.shops.filter((s) => s.change);
  const contested = x?.reviews.filter((r) => r.reported) ?? [];
  const buyers = x?.buyers ?? [];
  const todo = pending.length + changes.length + a.reports.length + contested.length + buyers.length + talks.length;
  const unread = m?.feedback.filter((f) => f.open).length ?? 0;
  const tabs: [Tab, string, number][] = [["traiter", "À traiter", todo], ["chiffres", "Chiffres", 0], ["clients", "Avis clients", 0], ["avis", "Boîte à avis", unread], ["boutiques", "Boutiques", 0]];

  return (
    <div className="wrap pt-5">
      <h1 className="text-2xl font-bold sm:text-3xl">Administration</h1>
      <div role="tablist" aria-label="Administration" className="no-scrollbar mt-4 flex gap-6 overflow-x-auto border-b border-line">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px shrink-0 border-b-[3px] py-3 font-semibold ${tab === k ? "border-madd" : "border-transparent text-ink-soft hover:text-ink"}`}>
            {label}
            {n > 0 && <span className="ml-2 rounded-md bg-madd px-1.5 py-0.5 text-sm text-navy">{n}</span>}
          </button>
        ))}
      </div>
      {tab === "chiffres" && (m ? <Numbers m={m} users={a.stats.users} /> : <p className="mt-6">Les chiffres n&apos;ont pas pu être lus. Recharge la page.</p>)}
      {tab === "clients" && (x?.reviews.length ? <ul className="mt-2 max-w-3xl divide-y divide-line">{x.reviews.map((r) => <ReviewLine key={r.id} r={r} at={at} run={run} />)}</ul> : <p className="mt-6 text-ink-soft">Aucun avis client pour l&apos;instant.</p>)}
      {tab === "avis" && <Inbox list={m?.feedback ?? []} at={at} run={run} />}
      <div className={`mt-6 grid gap-10 lg:grid-cols-[1fr_300px] ${tab === "traiter" || tab === "boutiques" ? "" : "hidden"}`}>
        <div className="grid min-w-0 content-start gap-10">
          <section className={tab === "traiter" ? "" : "hidden"}>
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
              {contested.map((r) => (
                <ReviewLine key={r.id} r={r} at={at} run={run} />
              ))}
              {talks.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold">Discussion signalée : {t.shopName} et {t.buyer}</p>
                    <p>
                      Par {t.bySeller ? "la boutique" : "le client"}, {ago(t.at, at)}. « {t.why} »
                    </p>
                    <details className="mt-1">
                      <summary className="cursor-pointer underline">Lire la discussion</summary>
                      <ul className="mt-2 grid gap-1.5">
                        {t.messages.map((m) => (
                          <li key={m.id} className="break-words">
                            <b>{m.seller ? t.shopName : t.buyer} :</b> {m.body}
                            {m.image && <ChatPhoto path={m.image} />}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                  <Block run={run} id={t.buyerId} name={t.buyer} />
                  <Suspend run={run} id={t.shopId} label="Suspendre la boutique" />
                  <button className="btn btn-ghost btn-sm" onClick={() => run("admin_close_thread", { p_thread: t.id, p_reopen: true })}>
                    Rouvrir
                  </button>
                  <button className="btn btn-navy btn-sm" onClick={() => run("admin_close_thread", { p_thread: t.id })}>
                    Classer
                  </button>
                </li>
              ))}
              {buyers.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                  <p className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">
                      Client signalé : {b.name} {b.times > 1 && `(${b.times} fois)`}
                    </span>
                    Par {b.shopName}, commande n° {b.code}, {ago(b.createdAt, at)}
                    <span className="block">« {b.details} »</span>
                  </p>
                  <a className="btn btn-ghost btn-sm" href={wa(b.phone, `Bonjour ${b.name}, ici ESP Market, à propos de ta commande n° ${b.code}.`)} target="_blank" rel="noreferrer">
                    Écrire
                  </a>
                  <Block run={run} id={b.userId} name={b.name} />
                  <button className="btn btn-navy btn-sm" onClick={() => run("admin_close_buyer", { p_order: b.id })}>
                    Classer
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className={tab === "boutiques" ? "" : "hidden"}>
            <h2 className="sr-only">Boutiques</h2>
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
                        {s.status === "suspended" ? `Suspendue : ${s.reason}` : `${s.products} produit${s.products > 1 ? "s" : ""}, ${s.sales} vente${s.sales > 1 ? "s" : ""}${s.rating !== null ? `, ${Number(s.rating).toLocaleString("fr-FR")} sur 5` : ""}`}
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

          {tab === "boutiques" && !!x?.blocked.length && (
            <section>
              <h2 className="text-xl font-bold">Comptes bloqués</h2>
              <ul className="mt-1 divide-y divide-line text-sm">
                {x.blocked.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <p className="flex-1">
                      <b>{p.name}</b> {p.phone && formatPhone(p.phone)}
                    </p>
                    <button className="btn btn-ghost btn-sm" onClick={() => run("admin_block", { p_user: p.id, p_blocked: false })}>
                      Débloquer
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {tab === "boutiques" && a.hidden.length > 0 && (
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
          {wishes.length > 0 && (
            <section>
              <h2 className="text-base font-bold">Demandes des étudiants</h2>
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

type Run = (fn: string, args: Record<string, unknown>) => Promise<void>;

function Numbers({ m, users }: { m: AdminStats; users: number }) {
  const of = (k: "visits" | "users" | "orders" | "revenue") => m.days.map((d) => ({ day: d.day, value: d[k] }));
  const closed = m.statuses.done + m.statuses.declined + m.statuses.cancelled;
  const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)} %` : "pas encore");
  const facts: [string, string, string][] = [
    ["Clients revenus acheter", share(m.again, m.buyers), `${m.again} sur ${m.buyers} clients servis`],
    ["Commandes qui aboutissent", share(m.statuses.done, closed), `${m.statuses.declined} refusées, ${m.statuses.cancelled} annulées`],
    ["Commandes apportées", share(m.delivered, m.statuses.done), `${m.delivered} sur ${m.statuses.done} remises`],
    ["Comptes au total", String(users), "depuis le début"],
  ];
  return (
    <div className="mt-6">
      <p className="text-sm text-ink-soft">30 derniers jours. Le plus important est le premier chiffre : il dit si les gens reviennent.</p>
      <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map(([label, value, note]) => (
          <div key={label} className="panel flex flex-col p-4">
            <dt className="text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-bold">{value}</dd>
            <dd className="mt-auto pt-1 text-sm text-ink-soft">{note}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <DayBars title="Visites (une par personne et par jour)" days={of("visits")} />
        <DayBars title="Commandes" days={of("orders")} />
        <DayBars title="Argent échangé entre étudiants" days={of("revenue")} unit="FCFA" />
        <DayBars title="Nouveaux comptes" days={of("users")} />
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-3">
        <Ranking title="Boutiques, par commandes remises" items={m.shops.map((x) => ({ name: x.name, n: x.n, note: formatPrice(x.revenue) }))} />
        <Ranking title="Produits les plus vendus" items={m.products} />
        <Ranking title="Rayons, par commandes" items={m.categories.map((x) => ({ name: CATEGORIES.find((c) => c.id === x.name)?.label ?? x.name, n: x.n }))} />
      </div>
    </div>
  );
}

function Inbox({ list, at, run }: { list: AdminStats["feedback"]; at: number; run: Run }) {
  if (!list.length) return <p className="mt-6 text-ink-soft">Aucun avis pour l&apos;instant. La boîte est dans le pied de page, le compte et l&apos;espace vendeur.</p>;
  return (
    <ul className="mt-2 max-w-3xl divide-y divide-line">
      {list.map((f) => (
        <li key={f.id} className={`py-5 ${f.open ? "" : "opacity-70"}`}>
          <p className="text-sm text-ink-soft">
            <b className="text-ink">{FEEDBACK[f.kind].label}</b>, {f.author}
            {f.shop && ` (${f.shop})`}, {ago(f.createdAt, at)}
          </p>
          <p className="mt-1 whitespace-pre-line break-words">{f.text}</p>
          {f.reply && <p className="mt-2 text-sm">Ta réponse : {f.reply}</p>}
          {f.open && (
            <div className="mt-3 flex gap-2">
              <button
                className="btn btn-navy btn-sm"
                onClick={() => {
                  const t = prompt("Ta réponse (la personne sera prévenue) :")?.trim().slice(0, 500);
                  if (t) void run("admin_feedback", { p_id: f.id, p_reply: t });
                }}
              >
                Répondre
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => run("admin_feedback", { p_id: f.id })}>
                Classer
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function ReviewLine({ r, at, run }: { r: AdminAbuse["reviews"][number]; at: number; run: Run }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-4 text-sm">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <Stars n={r.rating} />
          <b>{r.author}</b> sur{" "}
          <Link href={`/v/${r.slug}`} className="underline">
            {r.shopName}
          </Link>
          , {ago(r.createdAt, at)}
          {r.reported && <b className="text-bad">Contesté par le vendeur</b>}
          {r.hidden && <span className="text-ink-soft">(masqué)</span>}
        </p>
        {r.comment && <p className="mt-1 break-words">« {r.comment} »</p>}
        {r.reply && <p className="text-ink-soft">Réponse : {r.reply}</p>}
        {r.signs.length > 0 && <p className="mt-1 font-semibold">À vérifier : {r.signs.join(", ")}</p>}
      </div>
      {(r.reported || r.hidden) && (
        <button className="btn btn-ghost btn-sm" onClick={() => run("admin_review", { p_order: r.id, p_hidden: false })}>
          {r.hidden ? "Remettre" : "Garder"}
        </button>
      )}
      {!r.hidden && (
        <button className="btn btn-ghost btn-sm" onClick={() => run("admin_review", { p_order: r.id, p_hidden: true })}>
          Masquer
        </button>
      )}
      {r.userId && <Block run={run} id={r.userId} name={r.author} />}
    </li>
  );
}

function Block({ run, id, name }: { run: Run; id: string; name: string }) {
  return (
    <button
      className="btn btn-sm text-bad hover:underline"
      onClick={() => {
        const why = ask(`Bloquer ${name} ? Ses commandes en cours s'arrêtent, sa boutique et ses avis disparaissent. Raison :`);
        if (why) void run("admin_block", { p_user: id, p_blocked: true, p_reason: why });
      }}
    >
      Bloquer
    </button>
  );
}
