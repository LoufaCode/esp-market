"use client";

import { useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { ago, formatPhone, formatPrice, isLive, isOpen, orderTotal, priceLabel, sellerStatus, wa } from "@/lib/catalog";
import { act, actions, useStore } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { Avatar } from "@/components/Avatar";
import { ChatButton } from "@/components/Chat";
import { Jaay } from "@/components/Jaay";
import { PushButton } from "@/components/Push";
import { ProductImage, ShopLogo } from "@/components/ProductCard";
import { ShareButton } from "@/components/Share";
import { PayPicker } from "@/components/Pay";
import { Field, ShopForm } from "@/components/ShopForm";
import { WhatsAppAlerts } from "@/components/WhatsAppAlerts";
import { Toggle } from "@/components/Toggle";
import type { MyShop, Order, OrderStatus, Pay, Product } from "@/lib/types";

export default function SellerPage() {
  const { shop, ready, user } = useStore();
  if (!ready) return <div className="min-h-[70vh]" />;
  return shop ? <Dashboard shop={shop} /> : <Onboarding logged={!!user} />;
}

function Onboarding({ logged }: { logged: boolean }) {
  return (
    <div className="wrap pt-4">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="grid min-h-[260px] grid-cols-[1fr_auto] overflow-hidden rounded-[18px] bg-navy text-white lg:flex lg:flex-col lg:justify-between">
          <div className="self-center p-6 sm:p-10 lg:self-auto">
            <h1 className="display text-4xl sm:text-6xl">Ta boutique à l&apos;ESP</h1>
            <p className="mt-4 max-w-md text-white/80">
              Tu ajoutes tes produits, les commandes arrivent ici et sur ton WhatsApp. Le client te paie directement, et ESP Market ne prend rien.
            </p>
          </div>
          <Jaay pose="coucou" className="hop -mb-10 w-32 self-end sm:w-48 lg:mr-10 lg:w-60" />
        </div>
        <div className="lg:py-6">
          {logged ? (
            <>
              <h2 className="text-2xl font-bold">Ouvrir ma boutique</h2>
              <p className="mb-5 mt-1 text-sm text-ink-soft">Six réponses suffisent. Logo, couleur et livraison : quand tu veux, après.</p>
              <ShopForm submit="Ouvrir ma boutique" onSubmit={async (p) => !!(await act("save_shop", { p }))} />
            </>
          ) : (
            <Gate why="Connecte-toi, puis ouvre ta boutique.">{() => null}</Gate>
          )}
        </div>
      </div>
    </div>
  );
}

/** Boutiques ouvertes avant les logos de paiement : une question, une réponse. */
function HowPaid() {
  const [pay, setPay] = useState<Pay[]>([]);
  return (
    <section className="panel mt-5 max-w-xl p-4">
      <h2 className="text-lg font-bold">Comment on te paie ?</h2>
      <p className="mb-3 text-sm text-ink-soft">Les clients verront ces logos sur tes produits.</p>
      <PayPicker value={pay} onChange={setPay} />
      <button className="btn btn-madd mt-3 w-full" disabled={!pay.length} onClick={() => void act("set_pay", { p_pay: pay }, "Enregistré")}>
        Enregistrer
      </button>
    </section>
  );
}

function Dashboard({ shop: v }: { shop: MyShop }) {
  const s = useStore();
  const open = s.shopOrders.filter(isOpen).sort((a, b) => rank(a) - rank(b) || a.createdAt - b.createdAt);
  const past = s.shopOrders.filter((o) => !isOpen(o)).slice(0, 15);
  const products = s.shopProducts;
  return (
    <div className="wrap pt-5">
      <div className="flex flex-wrap items-center gap-4">
        <ShopLogo vendor={v} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold sm:text-3xl">{v.shopName}</h1>
          <p className="flex flex-wrap gap-x-4 text-sm">
            <Link href="/vendeur/boutique" className="inline-flex min-h-11 items-center underline underline-offset-2">
              Modifier
            </Link>
            {v.status === "active" && !v.delivery && (
              <Link href="/vendeur/boutique" className="inline-flex min-h-11 items-center underline underline-offset-2">
                Proposer d&apos;apporter
              </Link>
            )}
            {v.status === "active" && (
              <Link href={`/v/${v.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-2">
                Voir comme un client
              </Link>
            )}
          </p>
        </div>
        {v.status === "active" && (
          <div className="flex w-full items-center justify-between gap-4 rounded-[14px] bg-page px-4 py-3 sm:w-auto">
            <span>
              <span className="block font-semibold">{v.selling ? "Boutique ouverte" : "Boutique fermée"}</span>
              <span className="text-sm text-ink-soft">{v.selling ? "Les clients peuvent commander" : "Personne ne peut commander"}</span>
            </span>
            <Toggle big on={v.selling} onChange={(on) => actions.setSelling(on)} label="Je vends maintenant" />
          </div>
        )}
      </div>

      {v.status === "pending" && (
        <Note pose="telephone" title="Ta boutique attend sa validation">
          On vérifie chaque vendeur avant de le montrer à toute l&apos;école. En attendant, ajoute tes produits : ils seront visibles dès que c&apos;est validé. Tu peux aussi{" "}
          <Link href="/vendeur/boutique" className="underline underline-offset-2">
            mettre ton logo, ta couleur et une phrase
          </Link>
          .
        </Note>
      )}
      {v.status === "suspended" && (
        <Note pose="dodo" title="Ta boutique est suspendue">
          Raison : {v.reason}
        </Note>
      )}
      {!v.pay?.length && v.status !== "suspended" && <HowPaid />}
      {v.change && (
        <p className="mt-4 rounded-[10px] bg-page p-3 text-sm">
          En attente de validation : {v.change.shopName}, {formatPhone(v.change.whatsapp)}.
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {v.status === "active" && (
            <section>
              <h2 className="text-xl font-bold">Commandes</h2>
              <PushButton className="mt-3" />
              <WhatsAppAlerts phone={v.whatsapp} />
              {open.length ? (
                <ul className="mt-3 grid gap-3">
                  {open.map((o) => (
                    <SellerOrder key={o.id} order={o} shop={v} />
                  ))}
                </ul>
              ) : (
                <div className="mt-3 flex items-center gap-4 rounded-[14px] bg-page p-4">
                  <Jaay pose="dodo" className="w-24 shrink-0" />
                  <p className="text-sm">Aucune commande à traiter. Partage ta boutique dans tes groupes pour en recevoir.</p>
                </div>
              )}
            </section>
          )}

          <section className={v.status === "active" ? "mt-10" : ""}>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Produits</h2>
              {v.status !== "suspended" && (
                <Link href="/vendeur/produit/nouveau" className="btn btn-madd btn-sm">
                  Ajouter
                </Link>
              )}
            </div>
            {products.length > 1 && (
              <p className="mt-1 text-sm text-ink-soft">
                {v.star ? "L'étoile marque ton produit phare : il passe en premier à l'accueil et dans ta boutique." : "Touche une étoile pour choisir ton produit phare : il passera en premier à l'accueil et dans ta boutique."}
              </p>
            )}
            {products.length ? (
              <ul className="mt-2 divide-y divide-line">
                {products.map((p) => (
                  <ProductLine key={p.id} product={p} shop={v} canStar={products.length > 1} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-ink-soft">Ajoute ton premier produit : une photo et un prix suffisent.</p>
            )}
          </section>

          {past.length > 0 && (
            <details className="mt-10">
              <summary className="cursor-pointer text-lg font-bold">Commandes passées</summary>
              <ul className="mt-2 divide-y divide-line text-sm">
                {past.map((o) => (
                  <li key={o.id} className="flex justify-between gap-4 py-2.5">
                    <span className="min-w-0 truncate">
                      {o.buyerName} : {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                    </span>
                    <span className="shrink-0 text-right text-ink-soft">
                      {sellerStatus(o)}, {formatPrice(o.total)}
                      <button className="ml-3 underline" onClick={() => reportBuyer(o)}>
                        Signaler
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <aside className="grid content-start gap-8">
          <section>
            <h2 className="font-bold">Tes 7 derniers jours</h2>
            <dl className="mt-2 divide-y divide-line text-sm [&_dd]:font-semibold [&_div]:flex [&_div]:justify-between [&_div]:py-2">
              <div>
                <dt>Vendu et remis</dt>
                <dd>{formatPrice(v.revenue)}</dd>
              </div>
              <div>
                <dt>Vues de tes produits</dt>
                <dd>{v.views}</dd>
              </div>
              <div>
                <dt>Abonnés</dt>
                <dd>{v.followers}</dd>
              </div>
              {v.ratings > 0 && (
                <div>
                  <dt>
                    <Link href="/vendeur/avis" className="inline-flex min-h-6 items-center underline underline-offset-2">
                      Note ({v.ratings} avis)
                    </Link>
                  </dt>
                  <dd>{v.rating === null ? "à partir de 3 clients" : `${Number(v.rating).toLocaleString("fr-FR")} sur 5`}</dd>
                </div>
              )}
            </dl>
            <Link href="/vendeur/chiffres" className="btn btn-ghost mt-3 w-full">
              Voir mes 30 derniers jours
            </Link>
          </section>
          {v.status === "active" && (
            <section>
              <h2 className="font-bold">Fais-toi connaître</h2>
              <p className="mt-1 text-sm text-ink-soft">Mets ton lien dans tes groupes et en statut.</p>
              <ShareButton title={v.shopName} path={`/v/${v.slug}`} className="btn btn-ghost mt-3 w-full">
                Partager ma boutique
              </ShareButton>
              <Link href="/vendeur/affiche" className="btn btn-ghost mt-2 w-full">
                Affiche et autocollants
              </Link>
            </section>
          )}
          <section>
            <h2 className="font-bold">Il te manque quelque chose ?</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Dis-nous ce qui t&apos;aiderait à vendre.{" "}
              <Link href="/avis" className="text-ink underline underline-offset-2">
                Écrire
              </Link>
            </p>
          </section>
          {s.wishes.length > 0 && (
            <section>
              <h2 className="font-bold">L&apos;ESP cherche</h2>
              <ul className="mt-2 divide-y divide-line text-sm">
                {s.wishes.slice(0, 6).map((w) => (
                  <li key={w.id} className="flex justify-between gap-3 py-2">
                    <span>{w.text}</span>
                    <span className="shrink-0 text-ink-soft">
                      {w.count} demande{w.count > 1 ? "s" : ""}
                    </span>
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

const rank = (o: Order) => ["sent", "accepted", "ready"].indexOf(o.status);

function Note({ pose, title, children }: { pose: "telephone" | "dodo"; title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 flex items-center gap-5 rounded-[14px] bg-madd-soft p-5">
      <Jaay pose={pose} className={pose === "dodo" ? "w-28 shrink-0" : "w-14 shrink-0"} />
      <div>
        <p className="text-lg font-bold">{title}</p>
        <p className="mt-1 text-sm">{children}</p>
      </div>
    </div>
  );
}

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string; message: (o: Order, v: MyShop) => string }>> = {
  sent: { to: "accepted", label: "Accepter", message: (o) => `Bonjour ${o.buyerName}, j'ai bien reçu ta commande n° ${o.code}.` },
  accepted: { to: "ready", label: "C'est prêt", message: (o, v) => `Bonjour ${o.buyerName}, je prépare ta commande n° ${o.code}. ${v.shopName}` },
  ready: { to: "done", label: "Remise et payée", message: (o, v) => `Bonjour ${o.buyerName}, ta commande n° ${o.code} est prête${o.delivery ? ", je te l'apporte" : ""} (${formatPrice(o.total)}). ${v.shopName}` },
};

/** Fausse commande, client qui ne vient jamais : l'admin regarde et peut bloquer le compte. */
function reportBuyer(o: Order) {
  const why = prompt(`Que s'est-il passé avec ${o.buyerName} ?`)?.trim().slice(0, 300);
  if (why) void act("report_buyer", { p_order: o.id, p_details: why }, "Merci, on regarde ça.");
}

function SellerOrder({ order: o, shop: v }: { order: Order; shop: MyShop }) {
  const { at, chat } = useStore();
  const n = NEXT[o.status]!;
  const [form, setForm] = useState<"prix" | "refus" | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn: string, args: Record<string, unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    if (await act(fn, { p_order: o.id, ...args }, done)) setForm(null);
    setBusy(false);
  };
  const quote = o.status === "sent" && o.quote;
  return (
    <li className={`panel p-4 ${o.status === "sent" ? "!border-madd" : ""}`}>
      <div className="flex items-center justify-between gap-4">
        <p className="flex min-w-0 items-center gap-2.5 font-bold">
          <Avatar name={o.buyerName} photo={o.buyerPhoto} size={36} />
          {o.buyerName} <span className="font-normal text-ink-soft">{ago(o.createdAt, at)}</span>
        </p>
        <p className="text-sm">{sellerStatus(o)}</p>
      </div>
      <ul className="mt-2">
        {o.items.map((i, k) => (
          <li key={k}>
            {i.qty} × {i.name}
          </li>
        ))}
      </ul>
      {o.delivery && <p className="mt-2 font-semibold">À apporter : {o.pickup}</p>}
      <p className="mt-2 text-sm text-ink-soft">
        {[orderTotal(o) + (o.fee ? ` (dont ${formatPrice(o.fee)} de frais)` : ""), !o.delivery && o.pickup && `retrait : ${o.pickup}`, `n° ${o.code}`].filter(Boolean).join(", ")}
      </p>
      {o.note && <p className="mt-1 text-sm">« {o.note} »</p>}
      {quote && !!o.proposed && (
        <p className="mt-2 rounded-[10px] bg-page p-2.5 text-sm">
          Tu as proposé <b>{formatPrice(o.proposed)}</b>. Attends le oui de {o.buyerName} avant de commencer.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {quote && (
          <button className={`btn btn-sm ${o.proposed ? "btn-ghost" : "btn-madd"}`} aria-expanded={form === "prix"} onClick={() => setForm(form === "prix" ? null : "prix")}>
            {o.proposed ? "Changer mon prix" : "Donner le prix final"}
          </button>
        )}
        {!(quote && o.proposed) && (
          <button className={`btn btn-sm ${quote ? "btn-ghost" : "btn-madd"}`} disabled={busy} onClick={() => run("set_order_status", { p_status: n.to })}>
            {quote ? `Accepter à ${formatPrice(o.total)}` : n.label}
          </button>
        )}
        {chat && (
          <ChatButton order={o.id} text={n.message(o, v)} className="btn btn-ghost btn-sm">
            Écrire
          </ChatButton>
        )}
        {o.phone && (
          <a className="btn btn-ghost btn-sm" href={wa(o.phone, n.message(o, v))} target="_blank" rel="noreferrer">
            {chat ? "WhatsApp" : "Écrire au client"}
          </a>
        )}
        <button
          className="btn btn-sm text-bad hover:underline"
          aria-expanded={form === "refus"}
          onClick={() => setForm(form === "refus" ? null : "refus")}
        >
          Refuser
        </button>
        <button className="btn btn-sm text-ink-soft hover:underline" onClick={() => reportBuyer(o)}>
          Signaler ce client
        </button>
      </div>
      {form === "prix" && <PriceAsk order={o} busy={busy} send={(p_total, p_note) => run("propose_price", { p_total, p_note }, "Prix envoyé au client")} />}
      {form === "refus" && <Refuse busy={busy} send={(p_reason) => run("set_order_status", { p_status: "declined", p_reason }, "Commande refusée")} />}
    </li>
  );
}

function ProductLine({ product: p, shop: v, canStar }: { product: Product; shop: MyShop; canStar: boolean }) {
  const star = v.star === p.id;
  const state = p.hidden
    ? "Masqué par l'administration"
    : !p.available
      ? p.waiting
        ? `Arrêté, ${p.waiting} ${p.waiting > 1 ? "personnes attendent" : "personne attend"}`
        : "Arrêté"
      : p.expired
        ? `Fini pour aujourd'hui (${p.until?.replace(":", " h ")})`
        : isLive(p, v)
          ? "En vente"
          : "Boutique fermée";
  return (
    <li className="flex items-center gap-4 py-3">
      <Link href={`/vendeur/produit/${p.id}`} className="group flex min-w-0 flex-1 items-center gap-4">
        <ProductImage src={p.images[0]} className={`h-16 w-16 shrink-0 rounded-xl ${p.available ? "" : "opacity-50"}`} />
        <span className="min-w-0">
          <span className="block truncate font-medium group-hover:underline">{p.name}</span>
          <span className="block text-sm text-ink-soft">
            {[priceLabel(p), p.stock !== null && `${p.stock} en stock`, p.orders > 0 && `${p.orders} client${p.orders > 1 ? "s" : ""} cette semaine`, !!p.likes && `${p.likes} j'aime`].filter(Boolean).join(", ")}
          </span>
          <span className={`text-sm ${p.hidden ? "text-bad" : isLive(p, v) ? "text-ok" : "text-ink-soft"}`}>{state}</span>
        </span>
      </Link>
      {canStar && !p.hidden && (
        <button
          type="button"
          aria-pressed={star}
          aria-label={star ? `${p.name} est ton produit phare` : `Choisir ${p.name} comme produit phare`}
          title={star ? "Ton produit phare" : "Choisir comme produit phare"}
          className="grid h-11 w-9 shrink-0 place-items-center rounded-lg hover:bg-page"
          onClick={() => act("set_star", { p_product: star ? null : p.id }, star ? "Produit phare retiré." : `${p.name} est ton produit phare.`)}
        >
          <Star size={24} aria-hidden="true" className={star ? "fill-[#ffc21a] text-[#ffc21a]" : "text-ink-soft"} />
        </button>
      )}
      <Toggle on={p.available} onChange={(on) => actions.setAvailable(p.id, on)} label={`${p.name} en vente`} />
    </li>
  );
}

function PriceAsk({ order: o, busy, send }: { order: Order; busy: boolean; send: (price: number, note: string) => void }) {
  const [price, setPrice] = useState(String(o.proposed ?? o.total));
  const [note, setNote] = useState("");
  return (
    <form
      className="mt-3 grid gap-3 rounded-[14px] bg-page p-3.5 sm:grid-cols-[9rem_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        send(Number(price), note);
      }}
    >
      <Field label="Prix final (FCFA)">
        <input className="field" required autoFocus inputMode="numeric" maxLength={7} value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
      </Field>
      <Field label="Ce que ça comprend (facultatif)">
        <input className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Avec chocolat et banane" />
      </Field>
      <button className="btn btn-madd" disabled={busy || Number(price) < 5}>
        {busy ? "Envoi…" : "Proposer"}
      </button>
    </form>
  );
}

const WHY = ["Je n'en ai plus", "Je ne suis pas à l'école", "Le lieu ou l'heure ne va pas", "Autre raison"];

function Refuse({ busy, send }: { busy: boolean; send: (why: string) => void }) {
  const [why, setWhy] = useState("");
  const [other, setOther] = useState("");
  const free = why === WHY[3];
  return (
    <form
      className="mt-3 grid gap-3 rounded-[14px] bg-page p-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        send(free ? other : why);
      }}
    >
      <Field label="Pourquoi ? Le client verra ta réponse.">
        <select className="field" required autoFocus value={why} onChange={(e) => setWhy(e.target.value)}>
          <option value="" disabled>
            Choisir une raison
          </option>
          {WHY.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </Field>
      {free && (
        <Field label="Explique en une phrase">
          <input className="field" required minLength={3} maxLength={200} value={other} onChange={(e) => setOther(e.target.value)} />
        </Field>
      )}
      <button className="btn btn-navy btn-sm justify-self-start" disabled={busy}>
        {busy ? "Envoi…" : "Refuser la commande"}
      </button>
    </form>
  );
}
