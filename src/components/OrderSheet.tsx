"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatPhone, formatPrice, isLive, orderMessage, wa } from "@/lib/catalog";
import { act, actions, askLogin, useStore, type Ordering } from "@/lib/store";
import type { Order, Product, User, Vendor } from "@/lib/types";
import { Jaay } from "./Jaay";
import { ProductImage } from "./ProductCard";
import { Field } from "./ShopForm";
import { WhatsAppIcon } from "./icons";

const DRAFT = "esp-market:draft";

/** Feuille de commande, ouverte par actions.order() depuis n'importe quelle page. */
export function OrderSheet() {
  const s = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const o = s.ordering;
  const product = o && s.products.find((p) => p.id === o.productId);
  const vendor = product && s.vendors.find((v) => v.id === product.vendorId);
  const open = !!(product && vendor);

  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) d.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  // Retour de connexion : on rouvre la commande là où elle en était.
  const logged = !!s.user;
  const path = usePathname();
  useEffect(() => {
    if (!logged || path === "/connexion") return;
    const raw = sessionStorage.getItem(DRAFT);
    if (!raw) return;
    sessionStorage.removeItem(DRAFT);
    actions.order(JSON.parse(raw));
  }, [logged, path]);

  return (
    <dialog ref={ref} className="sheet" aria-label="Commander" onClose={actions.closeOrder} onClick={(e) => e.target === e.currentTarget && actions.closeOrder()}>
      {open && <Sheet key={o!.productId} start={o!} vendor={vendor} products={s.products} user={s.user} />}
    </dialog>
  );
}

function Sheet({ start, vendor: v, products, user }: { start: Ordering; vendor: Vendor; products: Product[]; user: User | null }) {
  const shop = products.filter((p) => p.vendorId === v.id && isLive(p, v));
  const [qty, setQty] = useState<Record<string, number>>(start.qty ?? { [start.productId]: 1 });
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ? formatPhone(user.phone) : "");
  const [pickup, setPickup] = useState(start.pickup ?? "");
  const [note, setNote] = useState(start.note ?? "");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Order | null>(null);

  const chosen = shop.filter((p) => (qty[p.id] ?? 0) > 0);
  const [first] = useState(() => new Set(Object.keys(start.qty ?? { [start.productId]: 1 })));
  const others = shop.filter((p) => !first.has(p.id));
  const total = chosen.reduce((n, p) => n + p.price * qty[p.id], 0);
  const change = (p: Product, d: number) => setQty((q) => ({ ...q, [p.id]: Math.max(0, Math.min(p.stock ?? 100, 100, (q[p.id] ?? 0) + d)) }));

  if (sent)
    return (
      <div className="flex min-h-full flex-col items-center justify-center p-6 text-center">
        <Jaay pose="bravo" className="hop w-40" />
        <h2 className="display mt-5 text-3xl">C&apos;est commandé</h2>
        <p className="mt-3 max-w-xs text-ink-soft">
          {v.firstName} a reçu ta commande n° {sent.code}. Envoie aussi un message, la réponse sera plus rapide.
        </p>
        <a href={wa(sent.phone, orderMessage(sent))} target="_blank" rel="noreferrer" className="btn btn-wa mt-6 w-full max-w-xs py-3.5">
          <WhatsAppIcon /> Envoyer sur WhatsApp
        </a>
        <Link href="/commandes" onClick={actions.closeOrder} className="btn btn-ghost mt-2 w-full max-w-xs">
          Suivre ma commande
        </Link>
      </div>
    );

  return (
    <form
      className="flex min-h-full flex-col"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!user) {
          sessionStorage.setItem(DRAFT, JSON.stringify({ productId: start.productId, qty, pickup, note } satisfies Ordering));
          return askLogin();
        }
        setBusy(true);
        const r = await act<Order>("place_order", {
          p_shop: v.id,
          p_items: chosen.map((p) => ({ id: p.id, qty: qty[p.id] })),
          p_name: name,
          p_phone: phone,
          p_pickup: pickup,
          p_note: note,
        });
        setBusy(false);
        if (r) setSent(r.data);
      }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-5 py-3.5">
        <div>
          <h2 className="text-lg font-bold leading-tight">Ta commande</h2>
          <p className="text-sm text-ink-soft">{v.shopName}</p>
        </div>
        <button type="button" onClick={actions.closeOrder} aria-label="Fermer" className="-mr-2 rounded-lg p-2 hover:bg-page">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 px-5 pb-6">
        <ul className="divide-y divide-line">
          {shop.filter((p) => first.has(p.id)).map((p) => (
            <Line key={p.id} p={p} n={qty[p.id] ?? 0} change={change} />
          ))}
        </ul>
        {others.length > 0 && (
          <details className="border-t border-line" open={others.some((p) => qty[p.id])}>
            <summary className="cursor-pointer py-3 text-sm font-medium">Ajouter autre chose de la boutique</summary>
            <ul className="divide-y divide-line">
              {others.map((p) => (
                <Line key={p.id} p={p} n={qty[p.id] ?? 0} change={change} />
              ))}
            </ul>
          </details>
        )}

        <div className="mt-5 grid gap-4">
          <Field label="Tu récupères quand et où ?">
            <input className="field" maxLength={60} value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder="12 h 15, devant la bibliothèque" />
          </Field>
          <Field label="Une précision ? (facultatif)">
            <input className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sans piment" />
          </Field>
          {user && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ton prénom">
                <input className="field" required minLength={2} maxLength={60} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Ton WhatsApp">
                <input className="field" required inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="77 123 45 67" />
              </Field>
            </div>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white px-5 py-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-sm text-ink-soft">À payer en main propre</span>
          <span className="text-xl font-bold">{formatPrice(total)}</span>
        </div>
        <button className="btn btn-madd w-full py-3.5" disabled={!chosen.length || busy}>
          {busy ? "Envoi…" : user ? "Envoyer la commande" : "Se connecter et commander"}
        </button>
        <p className="mt-2.5 text-center text-xs text-ink-soft">
          Ne paie qu&apos;avec le produit en main.{" "}
          <Link href="/conditions" target="_blank" className="underline">
            Conditions
          </Link>
        </p>
      </div>
    </form>
  );
}

function Line({ p, n, change }: { p: Product; n: number; change: (p: Product, d: number) => void }) {
  const b = "grid h-9 w-9 place-items-center rounded-lg hover:bg-page disabled:opacity-30";
  return (
    <li className="flex items-center gap-3 py-3">
      <ProductImage src={p.images[0]} className="h-14 w-14 shrink-0 rounded-lg" />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block truncate font-medium">{p.name}</span>
        <span className="text-ink-soft">
          {formatPrice(p.price)} {p.unit}
        </span>
        {p.stock !== null && p.stock <= 5 && <span className="block text-xs text-bad">Plus que {p.stock}</span>}
      </span>
      <span className="flex items-center">
        <button type="button" className={b} disabled={!n} onClick={() => change(p, -1)} aria-label={`Moins de ${p.name}`}>
          <Minus size={17} />
        </button>
        <span className="w-7 text-center font-semibold tabular-nums">{n}</span>
        <button type="button" className={b} disabled={n >= (p.stock ?? 100)} onClick={() => change(p, 1)} aria-label={`Plus de ${p.name}`}>
          <Plus size={17} />
        </button>
      </span>
    </li>
  );
}
