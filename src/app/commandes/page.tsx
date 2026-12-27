"use client";

import Link from "next/link";
import { useState } from "react";
import { Star } from "lucide-react";
import { ago, buyerStatus, formatPrice, isLive, isOpen, isMinimum, orderMessage, wa } from "@/lib/catalog";
import { act, actions, useStore } from "@/lib/store";
import { ChatButton } from "@/components/Chat";
import { Gate } from "@/components/Gate";
import { Jaay } from "@/components/Jaay";
import { PushButton } from "@/components/Push";
import { ProductImage } from "@/components/ProductCard";
import { Stars } from "@/components/Reviews";
import type { Order } from "@/lib/types";

export default function OrdersPage() {
  return <Gate why="Connecte-toi pour voir tes commandes.">{() => <Orders />}</Gate>;
}

function Orders() {
  const s = useStore();
  const open = s.orders.filter(isOpen);
  const past = s.orders.filter((o) => !isOpen(o));
  if (!s.orders.length)
    return (
      <div className="wrap flex flex-col items-center py-14 text-center">
        <Jaay pose="telephone" className="w-28" />
        <h1 className="mt-6 text-2xl font-bold">Tu n&apos;as pas encore commandé.</h1>
        <Link href="/recherche?dispo=1" className="btn btn-madd mt-5">
          Voir ce qui est dispo
        </Link>
      </div>
    );
  return (
    <div className="wrap max-w-3xl pt-5">
      <h1 className="text-2xl font-bold sm:text-3xl">Mes commandes</h1>
      {open.length > 0 && <PushButton className="mt-4" />}
      {open.length > 0 && (
        <ul className="mt-5 grid gap-4">
          {open.map((o) => (
            <OpenOrder key={o.id} order={o} />
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold">Déjà passées</h2>
          <ul className="mt-2 divide-y divide-line">
            {past.map((o) => (
              <PastOrder key={o.id} order={o} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const STEPS = ["sent", "accepted", "ready"] as const;

function OpenOrder({ order: o }: { order: Order }) {
  const { at, chat } = useStore();
  const step = STEPS.indexOf(o.status as (typeof STEPS)[number]);
  return (
    <li className="panel p-4 sm:p-5">
      <div className="flex items-start gap-4">
        {/* Le moment où Jaay sert vraiment : il te la tend. */}
        {o.status === "ready" && <Jaay pose="sac" className="w-20 shrink-0 sm:w-24" />}
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{buyerStatus(o)}</p>
          <p className="text-sm text-ink-soft">
            {o.shopName}, n° {o.code}, {ago(o.createdAt, at)}
          </p>
        </div>
        <p className="shrink-0 text-right text-lg font-bold">{formatPrice(o.total)}{isMinimum(o) && <span className="block text-xs font-medium text-ink-soft">minimum</span>}</p>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1.5 text-xs" aria-hidden="true">
        {["Envoyée", "Acceptée", "Prête"].map((l, i) => (
          <span key={l} className={`border-t-4 pt-1.5 ${i <= step ? "border-madd font-semibold" : "border-line text-ink-soft"}`}>
            {l}
          </span>
        ))}
      </div>
      {o.status === "sent" && !!o.proposed && <Proposal key={o.proposed} order={o} price={o.proposed} />}
      {!!o.firstTotal && <p className="mt-3 text-sm text-ink-soft">Tu as accepté ce prix final. Au départ : {formatPrice(o.firstTotal)} minimum.</p>}
      <Items order={o} />
      {o.pickup && (
        <p className="mt-3 text-sm">
          {o.delivery ? `On te l'apporte : ${o.pickup}` : `Retrait : ${o.pickup}`}
          {!!o.fee && <span className="text-ink-soft"> ({formatPrice(o.fee)} de frais compris)</span>}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {o.status !== "sent" && (
          <button className="btn btn-madd" onClick={() => act("set_order_status", { p_order: o.id, p_status: "done" })}>
            {o.delivery ? "Je l'ai reçue" : "J'ai récupéré"}
          </button>
        )}
        {chat && <ChatButton order={o.id}>Écrire</ChatButton>}
        <a href={wa(o.phone, o.status === "sent" ? orderMessage(o) : `Salut, c'est pour ma commande n° ${o.code} sur ESP Market.`)} target="_blank" rel="noreferrer" className={chat ? "btn hover:underline" : "btn btn-ghost"}>
          {chat ? "WhatsApp" : "Écrire sur WhatsApp"}
        </a>
        {o.status !== "ready" && (
          <button className="btn text-bad hover:underline" onClick={() => confirm("Annuler cette commande ?") && act("set_order_status", { p_order: o.id, p_status: "cancelled" }, "Commande annulée")}>
            Annuler
          </button>
        )}
      </div>
    </li>
  );
}

/** Le vendeur a donné son prix : c'est le client qui dit oui ou non, et rien ne démarre avant. */
function Proposal({ order: o, price }: { order: Order; price: number }) {
  const [busy, setBusy] = useState(false);
  const answer = async (ok: boolean) => {
    if (busy) return;
    setBusy(true);
    await act("answer_price", { p_order: o.id, p_ok: ok, p_total: price }, ok ? "Prix accepté" : "Commande annulée");
    setBusy(false);
  };
  return (
    <div className="mt-4 rounded-[14px] bg-madd-soft p-4">
      <p className="font-bold">
        {o.shopName} te propose {formatPrice(price)}
      </p>
      <p className="mt-0.5 text-sm">{o.proposedNote ? `« ${o.proposedNote} »` : `Le prix de départ était ${formatPrice(o.total)}.`}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-madd" disabled={busy} onClick={() => answer(true)}>
          Accepter {formatPrice(price)}
        </button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => confirm("Refuser ce prix et annuler la commande ?") && answer(false)}>
          Refuser
        </button>
      </div>
    </div>
  );
}

function Items({ order: o }: { order: Order }) {
  return (
    <ul className="mt-4 grid gap-2">
      {o.items.map((i, k) => (
        <li key={k} className="flex items-center gap-3 text-sm">
          <ProductImage src={i.image} className="h-11 w-11 shrink-0 rounded-lg" />
          <span className="flex-1">
            {i.qty} × {i.name}
          </span>
          <span className="text-ink-soft">{formatPrice(i.price * i.qty)}</span>
        </li>
      ))}
    </ul>
  );
}

function PastOrder({ order: o }: { order: Order }) {
  const s = useStore();
  const again = o.items.filter((i) => {
    const p = s.products.find((x) => x.id === i.productId);
    return p && isLive(p, s.vendors.find((v) => v.id === p.vendorId));
  });
  return (
    <li className="py-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-semibold">{o.shopName}</p>
        <p className="text-sm text-ink-soft">
          {buyerStatus(o)}, {ago(o.createdAt, s.at)}
        </p>
      </div>
      {o.reason && <p className="mt-1 text-sm">Raison : {o.reason}</p>}
      <Items order={o} />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        {again.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={() => actions.order({ productId: again[0].productId!, qty: Object.fromEntries(again.map((i) => [i.productId!, i.qty])) })}>
            Commander à nouveau
          </button>
        )}
        {o.status === "done" && (o.rating ? <Stars n={o.rating} /> : <ReviewForm order={o} />)}
      </div>
    </li>
  );
}

function ReviewForm({ order: o }: { order: Order }) {
  const [n, setN] = useState(0);
  const [text, setText] = useState("");
  return (
    <form
      className="flex flex-wrap items-center gap-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void act("add_review", { p_order: o.id, p_rating: n, p_comment: text }, "Merci pour ton avis");
      }}
    >
      <fieldset className="flex items-center">
        <legend className="sr-only">Ta note</legend>
        {[1, 2, 3, 4, 5].map((k) => (
          <button type="button" key={k} onClick={() => setN(k)} aria-label={`${k} sur 5`} aria-pressed={n === k} className="grid h-11 w-11 place-items-center">
            <Star size={24} className={k <= n ? "fill-madd text-madd" : "text-ink-soft/50"} />
          </button>
        ))}
      </fieldset>
      {n > 0 && (
        <>
          <input className="field w-60 !py-2" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Un mot ? (facultatif)" aria-label="Commentaire" />
          <button className="btn btn-navy btn-sm">Publier</button>
        </>
      )}
    </form>
  );
}
