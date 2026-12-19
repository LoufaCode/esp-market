"use client";

import { useCallback, useEffect, useState } from "react";
import { Stars } from "@/components/Reviews";
import { SellerGate } from "@/components/SellerGate";
import { rpc } from "@/lib/backend";
import { ago } from "@/lib/catalog";
import { act, useStore } from "@/lib/store";
import type { ShopReview } from "@/lib/types";

export default function ShopReviewsPage() {
  return <SellerGate title="Avis de mes clients">{() => <List />}</SellerGate>;
}

function List() {
  const [list, setList] = useState<ShopReview[] | null>(null);
  const load = useCallback(() => rpc<ShopReview[]>("shop_inbox").then(setList, () => setList([])), []);
  useEffect(() => {
    void load();
  }, [load]);
  if (!list) return <div className="min-h-[60vh]" />;
  return (
    <div className="max-w-3xl">
      <p className="text-sm text-ink-soft">
        Seul un client qui a reçu sa commande peut noter, et chaque personne compte une fois. Ta note s&apos;affiche à partir de trois clients. Un avis injuste ? Réponds calmement, tout le monde te lit. S&apos;il est faux
        ou insultant, demande une vérification.
      </p>
      {!list.length && <p className="mt-6">Pas encore d&apos;avis.</p>}
      <ul className="mt-4 divide-y divide-line">
        {list.map((r) => (
          <Item key={r.id} r={r} reload={load} />
        ))}
      </ul>
    </div>
  );
}

function Item({ r, reload }: { r: ShopReview; reload: () => Promise<void> }) {
  const { at } = useStore();
  const [text, setText] = useState<string | null>(null);
  const send = async (args: Record<string, unknown>, done: string) => {
    if (!(await act("answer_review", { p_order: r.id, ...args }, done))) return;
    setText(null);
    await reload();
  };
  return (
    <li className="py-5">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <Stars n={r.rating} />
        <b>{r.author}</b>
        <span className="text-ink-soft">
          commande n° {r.code}, {ago(r.createdAt, at)}
        </span>
      </p>
      {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
      {r.reply && text === null && <p className="mt-2 rounded-[10px] bg-page p-3 text-sm">Ta réponse : {r.reply}</p>}
      {r.hidden ? (
        <p className="mt-2 text-sm text-ink-soft">Avis masqué par l&apos;administration. Il ne compte plus.</p>
      ) : text !== null ? (
        <form
          className="mt-3 grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send({ p_reply: text }, "Réponse publiée");
          }}
        >
          <textarea className="field" autoFocus maxLength={300} aria-label="Ta réponse" value={text} onChange={(e) => setText(e.target.value)} placeholder="Merci, ou ce que tu vas améliorer" />
          <div className="flex gap-2">
            <button className="btn btn-navy btn-sm">Publier</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(null)}>
              Annuler
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <button className="btn btn-ghost btn-sm" onClick={() => setText(r.reply ?? "")}>
            {r.reply ? "Modifier ma réponse" : "Répondre"}
          </button>
          {r.reported ? (
            <span className="text-ink-soft">Vérification demandée</span>
          ) : (
            <button className="btn btn-sm hover:underline" onClick={() => confirm("Demander à l'administration de vérifier cet avis ?") && send({ p_report: true }, "On vérifie cet avis.")}>
              Faux ou insultant
            </button>
          )}
        </div>
      )}
    </li>
  );
}
