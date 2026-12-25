"use client";

import Link from "next/link";
import { useState } from "react";
import { Bug, Heart, Lightbulb, Star } from "lucide-react";
import { FEEDBACK, ago } from "@/lib/catalog";
import type { AdminAbuse } from "@/lib/types";
import { Stars } from "@/components/Reviews";
import { Block, type Data, Item } from "./Kit";

const ICONS = { idee: <Lightbulb size={22} />, souci: <Bug size={22} />, bravo: <Heart size={22} /> };

/** Ce que les gens disent : du site (la boîte à avis) et des boutiques. */
export function Voices({ d }: { d: Data }) {
  const [on, setOn] = useState<"site" | "boutiques">("site");
  const box = d.m?.feedback ?? [];
  const reviews = d.x?.reviews ?? [];
  return (
    <div>
      <div className="flex gap-2">
        {([["site", "Sur le site", box.length], ["boutiques", "Sur les boutiques", reviews.length]] as const).map(([k, label, n]) => (
          <button key={k} aria-pressed={on === k} onClick={() => setOn(k)} className={`rounded-lg px-3.5 py-2.5 font-semibold ${on === k ? "bg-madd text-navy" : "bg-page hover:bg-line"}`}>
            {label} {n}
          </button>
        ))}
      </div>
      <ul className="mt-5 grid gap-3">
        {on === "site"
          ? box.map((f) => (
              <Item
                key={f.id}
                icon={ICONS[f.kind]}
                title={
                  <>
                    {FEEDBACK[f.kind].label} <span className="text-sm font-normal text-ink-soft">{f.author}{f.shop && ` (${f.shop})`}, {ago(f.createdAt, d.at)}</span>
                  </>
                }
                actions={
                  f.open && (
                    <>
                      <button
                        className="btn btn-madd btn-sm"
                        onClick={async () => {
                          const t = await d.ask({ title: `Répondre à ${f.author}`, text: `« ${f.text.slice(0, 160)} »`, cta: "Envoyer", max: 500 });
                          if (t) await d.run("admin_feedback", { p_id: f.id, p_reply: t });
                        }}
                      >
                        Répondre
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_feedback", { p_id: f.id })}>
                        Classer
                      </button>
                    </>
                  )
                }
              >
                <p className="mt-1 whitespace-pre-line break-words text-base">{f.text}</p>
                {f.reply && <p className="mt-2 rounded-lg bg-page p-2.5">Ta réponse : {f.reply}</p>}
              </Item>
            ))
          : reviews.map((r) => <ReviewLine key={r.id} r={r} d={d} />)}
      </ul>
      {!(on === "site" ? box : reviews).length && <p className="text-ink-soft">{on === "site" ? "Personne n'a encore écrit. La boîte est dans « Nous écrire », en bas du site." : "Aucun avis de client pour l'instant."}</p>}
    </div>
  );
}

export function ReviewLine({ r, d }: { r: AdminAbuse["reviews"][number]; d: Data }) {
  return (
    <Item
      icon={<Star size={22} />}
      title={
        <span className="flex flex-wrap items-center gap-x-2">
          <Stars n={r.rating} /> {r.author} sur
          <Link href={`/v/${r.slug}`} className="underline">
            {r.shopName}
          </Link>
        </span>
      }
      actions={
        <>
          {(r.reported || r.hidden) && (
            <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_review", { p_order: r.id, p_hidden: false })}>
              {r.hidden ? "Remettre" : "Garder"}
            </button>
          )}
          {!r.hidden && (
            <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_review", { p_order: r.id, p_hidden: true })}>
              Masquer
            </button>
          )}
          {r.userId && <Block d={d} id={r.userId} name={r.author} />}
        </>
      }
    >
      <p className="text-ink-soft">
        {ago(r.createdAt, d.at)}
        {r.hidden && ", masqué"}
      </p>
      {r.reported && <p className="font-semibold text-bad">Contesté par le vendeur</p>}
      {r.comment && <p className="mt-1 break-words text-base">« {r.comment} »</p>}
      {r.reply && <p className="mt-1 text-ink-soft">Réponse : {r.reply}</p>}
      {r.signs.length > 0 && <p className="mt-1 font-semibold">À vérifier : {r.signs.join(", ")}</p>}
    </Item>
  );
}
