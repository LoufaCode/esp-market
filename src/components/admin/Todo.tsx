"use client";

import { Avatar } from "@/components/Avatar";
import Link from "next/link";
import { Flag, MessageSquareWarning, Pencil, UserX } from "lucide-react";
import { ago, formatPhone } from "@/lib/catalog";
import { ChatPhoto } from "@/components/Chat";
import { Jaay } from "@/components/Jaay";
import { ShopLogo } from "@/components/ProductCard";
import { Block, type Data, Item, Suspend, WhatsApp, plural } from "./Kit";
import { Owner } from "./Shops";
import { ReviewLine } from "./Voices";

const REASONS: Record<string, string> = { arnaque: "arnaque", interdit: "produit interdit", faux: "faux produit", prix: "prix trompeur", autre: "autre raison" };

export function Todo({ d, todo }: { d: Data; todo: number }) {
  const { a, x, talks, at, run } = d;
  if (!todo)
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <Jaay pose="cafe" className="w-36" />
        <h2 className="display mt-5 text-3xl">Tout est propre</h2>
        <p className="mt-2 text-ink-soft">Les nouvelles boutiques et les signalements arriveront ici.</p>
      </div>
    );
  return (
    <ul className="grid gap-3">
      {a.shops
        .filter((s) => s.status === "pending")
        .map((s) => (
          <Item
            key={s.id}
            icon={<ShopLogo vendor={s} size={44} />}
            title={`${s.shopName} veut ouvrir`}
            actions={
              <>
                <button className="btn btn-madd btn-sm" onClick={() => run("admin_shop", { p_shop: s.id, p_status: "active" })}>
                  Valider
                </button>
                <WhatsApp phone={s.whatsapp} text={`Bonjour ${s.firstName}, ici ESP Market. Je vérifie ton numéro avant de valider ta boutique ${s.shopName}. C'est bien toi ?`}>Vérifier</WhatsApp>
                <Suspend d={d} id={s.id} name={s.shopName} label="Refuser" />
              </>
            }
          >
            <p>{[s.promo, `${plural(s.products, "produit")}`].filter(Boolean).join(", ")}</p>
            <Owner d={d} shop={s} />
            {s.bio && <p className="mt-1 text-ink-soft">« {s.bio} »</p>}
          </Item>
        ))}
      {a.shops
        .filter((s) => s.change)
        .map((s) => (
          <Item
            key={s.id}
            icon={<Pencil size={22} />}
            title={`${s.shopName} demande un changement`}
            actions={
              <>
                <button className="btn btn-madd btn-sm" onClick={() => run("admin_change", { p_shop: s.id, p_accept: true })}>
                  Accepter
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => run("admin_change", { p_shop: s.id, p_accept: false })}>
                  Refuser
                </button>
              </>
            }
          >
            <p className="text-ink-soft">
              Avant : {s.shopName}, {formatPhone(s.whatsapp)}
            </p>
            <p>
              Après :{" "}
              <b>
                {s.change!.shopName}, {formatPhone(s.change!.whatsapp)}
              </b>
            </p>
          </Item>
        ))}
      {a.reports.map((r) => (
        <Item
          key={r.id}
          icon={<Flag size={22} />}
          title={`Signalement : ${REASONS[r.reason] ?? r.reason}`}
          actions={
            <>
              {r.productId && (
                <button
                  className="btn btn-sm text-bad hover:underline"
                  onClick={async () => {
                    const why = await d.ask({ title: `Masquer « ${r.productName} » ?`, text: "Le vendeur verra cette raison.", reasons: ["Produit interdit sur le site", "Photo ou description trompeuse", "Prix trompeur", "Contrefaçon"], cta: "Masquer", danger: true });
                    if (why) await run("admin_product", { p_product: r.productId, p_hidden: true, p_reason: why });
                  }}
                >
                  Masquer le produit
                </button>
              )}
              <Suspend d={d} id={r.shopId} name={r.shopName} label="Suspendre" />
              <button className="btn btn-navy btn-sm" onClick={() => run("admin_close_report", { p_report: r.id })}>
                Classer
              </button>
            </>
          }
        >
          <p>
            {r.productId ? (
              <Link className="underline" href={`/p/${r.productId}`}>
                {r.productName}
              </Link>
            ) : (
              "Toute la boutique"
            )}
            , chez {r.shopName}, {ago(r.createdAt, at)}
          </p>
          {r.details && <p className="mt-1 break-words">« {r.details} »</p>}
        </Item>
      ))}
      {x?.reviews.filter((r) => r.reported).map((r) => <ReviewLine key={r.id} r={r} d={d} />)}
      {talks.map((t) => (
        <Item
          key={t.id}
          icon={t.buyerPhoto ? <Avatar name={t.buyer} photo={t.buyerPhoto} size={24} /> : <MessageSquareWarning size={22} />}
          title={`Discussion signalée : ${t.shopName} et ${t.buyer}`}
          actions={
            <>
              <Block d={d} id={t.buyerId} name={t.buyer} />
              <Suspend d={d} id={t.shopId} name={t.shopName} label="Suspendre la boutique" />
              <button className="btn btn-ghost btn-sm" onClick={() => run("admin_close_thread", { p_thread: t.id, p_reopen: true })}>
                Rouvrir
              </button>
              <button className="btn btn-navy btn-sm" onClick={() => run("admin_close_thread", { p_thread: t.id })}>
                Classer
              </button>
            </>
          }
        >
          <p>
            Par {t.bySeller ? "la boutique" : "le client"}, {ago(t.at, at)}. « {t.why} »
          </p>
          <details className="mt-2">
            <summary className="cursor-pointer font-semibold underline">Lire la discussion</summary>
            <ul className="mt-2 grid gap-1.5">
              {t.messages.map((m) => (
                <li key={m.id} className={`w-fit max-w-full break-words rounded-xl px-3 py-2 ${m.seller ? "bg-madd-soft" : "bg-page"}`}>
                  <b>{m.seller ? t.shopName : t.buyer} :</b> {m.body}
                  {m.image && <ChatPhoto path={m.image} />}
                </li>
              ))}
            </ul>
          </details>
        </Item>
      ))}
      {x?.buyers.map((b) => (
        <Item
          key={b.id}
          icon={<UserX size={22} />}
          title={`Client signalé : ${b.name}${b.times > 1 ? ` (${b.times} fois)` : ""}`}
          actions={
            <>
              <WhatsApp phone={b.phone} text={`Bonjour ${b.name}, ici ESP Market, à propos de ta commande n° ${b.code}.`} />
              <Block d={d} id={b.userId} name={b.name} />
              <button className="btn btn-navy btn-sm" onClick={() => run("admin_close_buyer", { p_order: b.id })}>
                Classer
              </button>
            </>
          }
        >
          <p>
            Par {b.shopName}, commande n° {b.code}, {ago(b.createdAt, at)}
          </p>
          <p className="mt-1 break-words">« {b.details} »</p>
        </Item>
      ))}
    </ul>
  );
}
