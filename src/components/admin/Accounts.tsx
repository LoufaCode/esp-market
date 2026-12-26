"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Search, ShieldCheck } from "lucide-react";
import { ago, formatPhone, normalize } from "@/lib/catalog";
import type { AdminAccount } from "@/lib/types";
import { Avatar } from "@/components/Avatar";
import { Block, type Data, WhatsApp, download, plural } from "./Kit";

const FILTERS = {
  tous: ["Tous", () => true],
  acheteurs: ["Sans boutique", (u: AdminAccount) => !u.shop],
  vendeurs: ["Vendeurs", (u: AdminAccount) => !!u.shop],
  clients: ["Ont commandé", (u: AdminAccount) => u.orders > 0],
  bloques: ["Bloqués", (u: AdminAccount) => u.blocked],
  admins: ["Admins", (u: AdminAccount) => u.admin],
} as const;

const SORTS = {
  recents: ["Plus récents", (a: AdminAccount, b: AdminAccount) => b.createdAt - a.createdAt],
  anciens: ["Plus anciens", (a: AdminAccount, b: AdminAccount) => a.createdAt - b.createdAt],
  connexion: ["Dernière connexion", (a: AdminAccount, b: AdminAccount) => (b.seenAt ?? 0) - (a.seenAt ?? 0)],
  commandes: ["Plus de commandes", (a: AdminAccount, b: AdminAccount) => b.orders - a.orders],
  nom: ["Nom, de A à Z", (a: AdminAccount, b: AdminAccount) => a.name.localeCompare(b.name, "fr")],
} as const;

const SHOP = { active: "en ligne", pending: "à valider", suspended: "suspendue" } as const;
const PAGE = 50;
const day = (t: number) => new Date(t).toLocaleDateString("fr-FR", { timeZone: "Africa/Dakar" });

/** Tous les comptes du site. Nommer un admin n'est pas possible ici, et la base le refuse. */
export function Accounts({ d }: { d: Data }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<keyof typeof FILTERS>("tous");
  const [sort, setSort] = useState<keyof typeof SORTS>("recents");
  const [max, setMax] = useState(PAGE);
  const all = d.people;
  if (!all) return <p className="text-ink-soft">La liste des comptes n&apos;a pas pu être lue. Touche « Actualiser ».</p>;
  const words = normalize(q);
  const text = (u: AdminAccount) => normalize([u.name, u.email, u.phone, u.phone && formatPhone(u.phone), u.shop?.name].filter(Boolean).join(" "));
  const shown = all.filter((u) => FILTERS[f][1](u) && text(u).includes(words)).sort(SORTS[sort][1]);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="field flex min-w-0 flex-1 basis-64 items-center gap-2 !py-0">
          <Search size={18} className="shrink-0 text-ink-soft" />
          <input className="min-w-0 flex-1 bg-transparent py-2.5 outline-none" aria-label="Chercher un compte" placeholder="Nom, e-mail, numéro, boutique" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="field !w-auto" aria-label="Trier les comptes" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>
          {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
            <option key={k} value={k}>
              {SORTS[k][0]}
            </option>
          ))}
        </select>
        <button
          className="btn btn-ghost"
          onClick={() =>
            download("comptes-esp-market.csv", [
              ["Nom", "E-mail", "Numéro", "Inscrit le", "Dernière connexion", "Commandes", "Reçues", "Boutique", "Rôle", "État"],
              ...shown.map((u) => [u.name, u.email ?? "", u.phone ? formatPhone(u.phone) : "", day(u.createdAt), u.seenAt ? day(u.seenAt) : "", u.orders, u.done, u.shop?.name ?? "", u.admin ? "Admin" : u.shop ? "Vendeur" : "Acheteur", u.blocked ? "Bloqué" : "Actif"]),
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
      {!shown.length && <p className="mt-6 text-ink-soft">Aucun compte ici.</p>}
      {!!shown.length && (
        <ul className="panel mt-5 divide-y divide-line">
          {shown.slice(0, max).map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
              <Avatar name={u.name} size={44} />
              <div className="min-w-0 flex-1 basis-52">
                <p className="flex flex-wrap items-center gap-x-2 font-bold">
                  <span className="min-w-0 break-words">{u.name || "Sans nom"}</span>
                  {u.admin && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-navy px-1.5 py-0.5 text-xs text-white">
                      <ShieldCheck size={13} /> Admin
                    </span>
                  )}
                  {u.blocked && <span className="rounded-md bg-page px-1.5 py-0.5 text-xs text-bad">Bloqué</span>}
                </p>
                {u.email && (
                  <a href={`mailto:${u.email}`} className="block truncate text-sm text-ink-soft underline-offset-2 hover:underline">
                    {u.email}
                  </a>
                )}
                {u.phone && (
                  <a href={`tel:+${u.phone}`} className="text-sm font-semibold underline-offset-2 hover:underline">
                    {formatPhone(u.phone)}
                  </a>
                )}
              </div>
              <div className="min-w-0 text-sm text-ink-soft max-sm:w-full max-sm:pl-15 sm:basis-52">
                <p>Inscrit {ago(u.createdAt, d.at)}</p>
                {u.seenAt && <p>Dernière connexion {ago(u.seenAt, d.at)}</p>}
                <p>{u.orders ? `${plural(u.orders, "commande")}, ${plural(u.done, "reçue")}` : "Aucune commande"}</p>
                {u.shop && (
                  <p className="truncate text-ink">
                    {u.shop.status === "active" ? (
                      <Link href={`/v/${u.shop.slug}`} className="font-semibold hover:underline">
                        {u.shop.name}
                      </Link>
                    ) : (
                      <b>{u.shop.name}</b>
                    )}
                    , {SHOP[u.shop.status]}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:pl-11">
                {u.phone && !u.admin && <WhatsApp phone={u.phone} text={`Salut ${u.name}, ici ESP Market.`} />}
                {u.blocked ? (
                  <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_block", { p_user: u.id, p_blocked: false })}>
                    Débloquer
                  </button>
                ) : (
                  !u.admin && <Block d={d} id={u.id} name={u.name || "ce compte"} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {shown.length > max && (
        <button className="btn btn-ghost mt-4" onClick={() => setMax(max + PAGE)}>
          Voir plus
        </button>
      )}
      <p className="mt-4 text-sm text-ink-soft">{plural(shown.length, "compte")}. Ces coordonnées sont réservées aux admins : ne les partage pas. Un admin ne s&apos;ajoute jamais depuis le site.</p>
    </div>
  );
}
