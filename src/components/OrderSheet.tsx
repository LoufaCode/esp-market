"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatPhone, formatPrice, isLive, orderMessage, priceLabel, unitOf, wa } from "@/lib/catalog";
import { act, actions, askLogin, useStore, type Ordering } from "@/lib/store";
import type { Order, Product, User, Vendor } from "@/lib/types";
import { Avatar } from "./Avatar";
import { Jaay } from "./Jaay";
import { PushButton } from "./Push";
import { PayList } from "./Pay";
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
  const [qty, setQty] = useState<Record<string, number>>(start.qty ?? (products.find((p) => p.id === start.productId)?.options?.length ? {} : { [start.productId]: 1 }));
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ? formatPhone(user.phone) : "");
  // Déjà donnés une fois : on les rappelle sur une ligne au lieu de les redemander.
  const [known, setKnown] = useState(!!user?.phone && (user?.name.trim().length ?? 0) >= 2);
  const [pickup, setPickup] = useState(start.pickup ?? "");
  const d = v.delivery;
  // Sans frais, la plupart des gens préfèrent qu'on vienne à eux. Avec des frais, c'est à eux de le demander.
  const [place, setPlace] = useState<string | null>(start.place !== undefined ? start.place : d && !d.fee && !d.min ? d.places[0] : null);
  const brought = !!d && place !== null;
  const [note, setNote] = useState(start.note ?? "");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Order | null>(null);
  // Le même contenu renvoyé (réseau qui coupe) garde sa clé : la base ne crée pas une deuxième commande.
  const attempt = useRef({ body: "", key: "" });

  // Une ligne par choix : « produit » ou « produit|taille ».
  const chosen = shop.flatMap((p) => (p.options?.length ? p.options : [""]).map((option) => ({ p, option, n: qty[keyOf(p, option)] ?? 0 }))).filter((x) => x.n > 0);
  const [first] = useState(() => new Set([start.productId, ...Object.keys(start.qty ?? {}).map((k) => k.split("|")[0])]));
  const others = shop.filter((p) => !first.has(p.id));
  const total = chosen.reduce((n, x) => n + x.p.price * x.n, 0);
  const due = total + (brought && total ? d.fee : 0);
  const quote = chosen.some((x) => x.p.priceFrom);
  const service = chosen.length > 0 && chosen.every((x) => x.p.category === "services");
  const short = brought && total < d.min ? d.min - total : 0;
  const missing = shop.find((p) => p.id === start.productId && p.options?.length && !chosen.some((x) => x.p.id === p.id));
  const change = (p: Product, option: string, by: number) =>
    setQty((q) => {
      const k = keyOf(p, option);
      const others = Object.entries(q).reduce((n, [x, m]) => (x !== k && x.split("|")[0] === p.id ? n + m : n), 0);
      return { ...q, [k]: Math.max(0, Math.min((p.stock ?? 100) - others, 100, (q[k] ?? 0) + by)) };
    });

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
        <PushButton className="mt-2 w-full max-w-xs" />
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
          sessionStorage.setItem(DRAFT, JSON.stringify({ productId: start.productId, qty, pickup, note, place } satisfies Ordering));
          return askLogin();
        }
        if (busy) return;
        setBusy(true);
        const args = {
          p_shop: v.id,
          p_items: chosen.map((x) => ({ id: x.p.id, qty: x.n, ...(x.option && { option: x.option }) })),
          p_name: name,
          p_phone: phone,
          p_pickup: brought ? `${place}, ${pickup.trim()}`.replace(/, $/, "") : pickup,
          ...(brought && { p_delivery: true }),
          p_total: due,
          p_note: note,
        };
        const body = JSON.stringify(args);
        if (attempt.current.body !== body) attempt.current = { body, key: crypto.randomUUID() };
        const r = await act<Order>("place_order", { ...args, p_key: attempt.current.key });
        setBusy(false);
        if (r) setSent(r.data);
      }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-paper px-5 py-3.5">
        <div>
          <h2 className="text-lg font-bold leading-tight">Ta commande</h2>
          <p className="text-sm text-ink-soft">{v.shopName}</p>
        </div>
        <button type="button" onClick={actions.closeOrder} aria-label="Fermer" className="-mr-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-page">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 px-5 pb-6">
        <ul className="divide-y divide-line">
          {shop.filter((p) => first.has(p.id)).map((p) => (
            <Line key={p.id} p={p} qty={qty} change={change} main />
          ))}
        </ul>
        {others.length > 0 && (
          <details className="border-t border-line" open={others.some((p) => chosen.some((x) => x.p.id === p.id))}>
            <summary className="cursor-pointer py-3 text-sm font-medium">Ajouter autre chose de la boutique</summary>
            <ul className="divide-y divide-line">
              {others.map((p) => (
                <Line key={p.id} p={p} qty={qty} change={change} />
              ))}
            </ul>
          </details>
        )}

        <div className="mt-5 grid gap-4">
          {d && (
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-1.5 text-sm font-medium">Comment tu la reçois ?</legend>
              {[
                { on: true, title: "On me l'apporte", sub: d.fee ? `+ ${formatPrice(d.fee)}` : "Sans frais" },
                { on: false, title: "Je passe la prendre", sub: "Sans frais" },
              ].map((x) => (
                <label key={x.title} className={`cursor-pointer rounded-[10px] border-2 p-3 text-sm focus-within:outline-2 ${brought === x.on ? "border-select bg-page" : "border-line"}`}>
                  <input type="radio" name="reception" className="sr-only" checked={brought === x.on} onChange={() => setPlace(x.on ? (place ?? d.places[0]) : null)} />
                  <span className="block font-semibold">{x.title}</span>
                  <span className="text-ink-soft">{x.sub}</span>
                </label>
              ))}
            </fieldset>
          )}
          {brought ? (
            <>
              <Field label="Où ?">
                <select className="field" value={place} onChange={(e) => setPlace(e.target.value)}>
                  {d.places.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label={`Salle et heure${d.when ? ` (${v.firstName} passe : ${d.when})` : ""}`}>
                <input className="field" required minLength={3} maxLength={70} value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder="Salle 12, à la pause de 10 h" />
              </Field>
              {short > 0 && <p className="text-sm text-bad">{v.firstName} apporte à partir de {formatPrice(d.min)} : encore {formatPrice(short)}.</p>}
            </>
          ) : (
            <Field label={service ? "Pour quand, et comment on te le rend ?" : "Tu récupères quand et où ?"}>
              <input className="field" maxLength={60} value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder={service ? "Vendredi, sur WhatsApp" : "12 h 15, devant la bibliothèque"} />
            </Field>
          )}
          <Field label={service ? "Explique ce que tu veux" : "Une précision ? (facultatif)"}>
            <input className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={service ? "Une affiche A3 pour notre tournoi, samedi 10" : "Sans piment"} />
          </Field>
          {user && known && (
            <div className="flex items-center gap-3 rounded-[10px] border border-line p-3">
              <Avatar name={name} photo={user.photo} size={40} />
              <p className="min-w-0 flex-1 text-sm">
                <span className="block truncate font-semibold">{name}</span>
                <span className="text-ink-soft">{phone}</span>
              </p>
              <button type="button" className="p-1 text-sm underline" onClick={() => setKnown(false)}>
                Modifier
              </button>
            </div>
          )}
          {user && !known && (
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

      <div className="sticky bottom-0 border-t border-line bg-paper px-5 py-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-sm text-ink-soft">{quote ? "Au minimum, à" : "À payer à"} {v.firstName}{brought && d.fee ? `, dont ${formatPrice(d.fee)} pour l'apporter` : ""}</span>
          <span className="shrink-0 text-xl font-bold">{formatPrice(due)}{quote && <span className="text-sm font-semibold"> minimum</span>}</span>
        </div>
        {quote && <p className="mb-3 rounded-[10px] bg-page p-2.5 text-sm">{v.firstName} te propose ensuite le prix final. Rien n&apos;est engagé tant que tu n&apos;as pas dit oui.</p>}
        <PayList pay={v.pay} size={24} className="mb-3" />
        {chosen.some((x) => x.p.category === "parfums" || x.p.category === "beaute") && <p className="mb-2 text-center text-sm font-medium">Parfum, crème, maquillage : une fois ouvert, ça ne se rend plus.</p>}
        <button className="btn btn-madd w-full py-3.5" disabled={!chosen.length || !!missing || short > 0 || busy}>
          {busy ? "Envoi…" : missing ? "Choisis d'abord une option" : user ? "Envoyer la commande" : "Se connecter et commander"}
        </button>
        <p className="mt-2.5 text-center text-xs text-ink-soft">
          Ne paie qu&apos;avec le produit en main. En envoyant, tu acceptes les{" "}
          <Link href="/conditions" target="_blank" className="underline">
            conditions d&apos;utilisation
          </Link>
          .
        </p>
      </div>
    </form>
  );
}

const keyOf = (p: Product, option: string) => (option ? `${p.id}|${option}` : p.id);

function Line({ p, qty, change, main }: { p: Product; main?: boolean; qty: Record<string, number>; change: (p: Product, option: string, by: number) => void }) {
  const [option, setOption] = useState(p.options?.find((x) => qty[keyOf(p, x)]) ?? "");
  const need = !!p.options?.length && !option;
  const n = qty[keyOf(p, option)] ?? 0;
  const left = (p.stock ?? 100) - Object.entries(qty).reduce((t, [k, m]) => (k.split("|")[0] === p.id ? t + m : t), 0);
  const b = "grid h-11 w-11 place-items-center rounded-lg hover:bg-page disabled:opacity-30";
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <ProductImage src={p.images[0]} className="h-14 w-14 shrink-0 rounded-lg" />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block truncate font-medium">{p.name}</span>
        <span className="text-ink-soft">
          {priceLabel(p)} {unitOf(p.unit)}
        </span>
        {p.stock !== null && p.stock <= 5 && <span className="block text-xs text-bad">Plus que {p.stock}</span>}
      </span>
      <span className="flex items-center">
        <button type="button" className={b} disabled={!n} onClick={() => change(p, option, -1)} aria-label={`Moins de ${p.name}`}>
          <Minus size={17} />
        </button>
        <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite"><span className="sr-only">Quantité </span>{n}</span>
        <button type="button" className={b} disabled={need || left <= 0} onClick={() => change(p, option, 1)} aria-label={`Plus de ${p.name}`}>
          <Plus size={17} />
        </button>
      </span>
      {!!p.options?.length && (
        <fieldset className="flex w-full flex-wrap gap-2">
          <legend className="sr-only">Choix pour {p.name}</legend>
          {p.options.map((x) => {
            return (
              <label key={x} className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border-2 px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${option === x ? "border-select bg-page" : "border-line"}`}>
                <input
                  type="radio"
                  name={`choix-${p.id}`}
                  className="sr-only"
                  checked={option === x}
                  onChange={() => {
                    // Changer d'avis déplace la quantité, sans en ajouter. Le produit qu'on est venu commander part de 1.
                    if (option) change(p, option, -n);
                    change(p, x, n || (main && !option ? 1 : 0));
                    setOption(x);
                  }}
                />
                {x}
              </label>
            );
          })}
        </fieldset>
      )}
    </li>
  );
}
