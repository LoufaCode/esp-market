"use client";

import { Banknote, Clock, Eye, Lightbulb, PackageOpen, Search, ShoppingBag, UserPlus, Users } from "lucide-react";
import { ago, formatPrice } from "@/lib/catalog";
import type { Wish } from "@/lib/types";
import { Jaay } from "@/components/Jaay";
import { WhatsAppIcon } from "@/components/icons";
import { type Data, Item, WhatsApp, num, plural } from "./Kit";

const sum = (l: number[]) => l.reduce((n, x) => n + x, 0);

/** La semaine d'un coup d'œil, puis ce qu'il y a à faire pour qu'elle soit meilleure. */
export function Today({ d, todo, wishes }: { d: Data; todo: number; wishes: Wish[] }) {
  const { a, m, p, at } = d;
  const active = a.shops.filter((s) => s.status === "active");
  const empty = active.filter((s) => !s.products);
  const ignored = p?.looks.filter((x) => x.views >= 5 && !x.orders).slice(0, 3) ?? [];
  const tiles = m && [
    { k: "visits" as const, label: "Visites", icon: <Users size={20} />, tone: "bg-navy text-white", unit: "" },
    { k: "orders" as const, label: "Commandes", icon: <ShoppingBag size={20} />, tone: "bg-madd text-navy", unit: "" },
    { k: "revenue" as const, label: "Argent échangé", icon: <Banknote size={20} />, tone: "tone-yellow", unit: " F" },
    { k: "users" as const, label: "Nouveaux comptes", icon: <UserPlus size={20} />, tone: "tone-peach", unit: "" },
  ];
  const ideas = (p?.waiting.length ?? 0) + empty.length + ignored.length;
  return (
    <div className="grid gap-8">
      <section className="tone-yellow relative flex min-h-44 items-center overflow-hidden rounded-[18px] pl-5 pr-32 sm:pl-8 sm:pr-56">
        <div className="py-6">
          <h2 className="display text-3xl sm:text-5xl">{todo ? `${plural(todo, "chose")} à traiter` : "Rien à traiter"}</h2>
          <p className="mt-2 max-w-md sm:text-lg">{todo ? "Et non, ça va pas se régler tout seul." : active.length < 10 ? `${plural(active.length, "boutique")} en ligne. Va chercher les autres, elles vendent encore sur WhatsApp.` : "Profites-en, ça va pas durer."}</p>
          {todo > 0 && (
            <button className="btn btn-navy mt-4" onClick={() => d.go("traiter")}>
              Je m&apos;en occupe
            </button>
          )}
        </div>
        <Jaay pose={todo ? "telephone" : "cafe"} first className="absolute -bottom-6 right-1 h-44 w-auto sm:right-6 sm:h-48" />
      </section>

      {tiles && (
        <section>
          <h2 className="title">Cette semaine</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
            {tiles.map((t) => {
              const all = m.days.map((x) => x[t.k]);
              const last = all.slice(-7);
              const now = sum(last);
              const diff = now - sum(all.slice(-14, -7));
              const top = Math.max(1, ...last);
              return (
                <li key={t.k} className={`flex flex-col rounded-[18px] p-4 sm:p-5 ${t.tone}`}>
                  <p className="flex items-center gap-2 text-sm font-semibold sm:text-base">
                    {t.icon} {t.label}
                  </p>
                  <p className="display mt-2 text-3xl sm:text-5xl">
                    {num(now)}
                    <span className="text-lg sm:text-2xl">{t.unit}</span>
                  </p>
                  <p className="mt-1 text-sm">{diff ? `${num(Math.abs(diff))}${t.unit} de ${diff > 0 ? "plus" : "moins"} que la semaine d'avant` : "Pareil que la semaine d'avant"}</p>
                  <div className="mt-auto flex h-12 items-end gap-1 pt-3" aria-hidden="true">
                    {last.map((v, i) => (
                      <span key={i} className={`flex-1 rounded-t-[3px] bg-current ${i === 6 ? "" : "opacity-45"}`} style={{ height: `max(3px, ${(v / top) * 100}%)` }} />
                    ))}
                  </div>
                  <p className="mt-1 flex justify-between text-xs" aria-hidden="true">
                    <span className="max-sm:hidden">il y a 6 jours</span>
                    <span className="font-bold">aujourd&apos;hui : {num(last[6] ?? 0)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid items-start gap-8 xl:grid-cols-[1.6fr_1fr]">
        <section className="min-w-0">
          <h2 className="title">Pour vendre plus</h2>
          {!ideas && <p className="mt-3 text-ink-soft">Toutes les boutiques ont des produits et répondent à leurs clients. Rien à relancer.</p>}
          <ul className="mt-3 grid gap-3">
            {p?.waiting.map((o) => {
              const s = a.shops.find((x) => x.id === o.shopId);
              return (
                s && (
                  <Item key={o.id} icon={<Clock size={22} />} title={`${s.shopName} fait attendre un client`} actions={<WhatsApp phone={s.whatsapp} text={`Salut ${s.firstName}, un client attend ta réponse sur ESP Market (commande n° ${o.code}). Tu peux accepter ou refuser ici : https://esp-market.vercel.app/vendeur`}>Relancer</WhatsApp>}>
                    <p className="text-ink-soft">
                      Commande n° {o.code} de {formatPrice(o.total)}, envoyée {ago(o.createdAt, at)}.
                    </p>
                  </Item>
                )
              );
            })}
            {empty.map((s) => (
              <Item key={s.id} icon={<PackageOpen size={22} />} title={`${s.shopName} n'a rien en vente`} actions={<WhatsApp phone={s.whatsapp} text={`Salut ${s.firstName}, ta boutique ${s.shopName} est en ligne sur ESP Market mais elle est encore vide. Une photo, un nom, un prix, et c'est en vente : https://esp-market.vercel.app/vendeur/produit/nouveau`}>Relancer</WhatsApp>}>
                <p className="text-ink-soft">En ligne, mais les clients trouvent une page vide.</p>
              </Item>
            ))}
            {ignored.map((x) => (
              <Item key={x.id} icon={<Eye size={22} />} title={`« ${x.name} » est regardé, jamais commandé`}>
                <p className="text-ink-soft">
                  {plural(x.views, "personne")} en 30 jours, chez {x.shop}. Le prix ou la photo bloque peut-être.
                </p>
              </Item>
            ))}
          </ul>
        </section>
        <section className="panel min-w-0 p-5">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Search size={20} /> Ce que les gens cherchent
          </h2>
          {wishes.length ? (
            <ul className="mt-3 divide-y divide-line">
              {wishes.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 break-words">
                    <b>{w.text}</b> <span className="text-sm text-ink-soft">{plural(w.count, "personne")}</span>
                  </span>
                  <button className="shrink-0 text-sm text-ink-soft underline" onClick={() => d.run("admin_hide_wish", { p_wish: w.id })}>
                    Masquer
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">Aucune demande pour l&apos;instant.</p>
          )}
          <p className="mt-3 flex gap-2 text-sm">
            <Lightbulb size={18} className="mt-0.5 shrink-0" /> Envoie cette liste dans le groupe des vendeurs : ce sont des clients qui attendent.
          </p>
        </section>
      </div>

      <section className="panel flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#25d366] text-white">
          <WhatsAppIcon size={26} />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="font-bold">Le groupe WhatsApp</h2>
          <p className="text-sm text-ink-soft">Partage toujours esp-market.vercel.app/whatsapp. Si tu réinitialises le lien du groupe, colle le nouveau ici.</p>
        </div>
        <a className="btn btn-ghost btn-sm" href="/whatsapp" target="_blank" rel="noreferrer">
          Essayer
        </a>
        <button
          className="btn btn-madd btn-sm"
          onClick={async () => {
            const link = await d.ask({ title: "Le nouveau lien du groupe", text: "Dans WhatsApp : infos du groupe, puis « Inviter via un lien ».", cta: "Enregistrer" });
            if (link) await d.run("admin_group_link", { p_link: link });
          }}
        >
          Changer le lien
        </button>
      </section>
    </div>
  );
}
