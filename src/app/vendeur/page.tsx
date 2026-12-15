"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Check, Copy, Eye, LogOut, MessageCircle, Pencil, Plus, Search, Store, TrendingUp, Users } from "lucide-react";
import { formatPrice, isLive, photo } from "@/lib/catalog";
import { actions, followersOf, useStore } from "@/lib/store";
import { Price, ProductImage, ShopLogo } from "@/components/ProductCard";
import { Toggle } from "@/components/Toggle";
import { ShopForm } from "@/components/ShopForm";
import { WhatsAppIcon } from "@/components/icons";
import type { Product, Vendor } from "@/lib/types";

export default function SellerPage() {
  const s = useStore();
  const me = s.vendors.find((v) => v.id === s.me);
  return me ? <Dashboard vendor={me} /> : <Onboarding />;
}

/* ───────────── Pas encore de boutique ───────────── */

function Onboarding() {
  const s = useStore();
  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-8">
      <div className="grid overflow-hidden rounded-2xl bg-white lg:grid-cols-[1.05fr_1fr]">
        <div className="relative min-h-[260px] overflow-hidden bg-navy text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("etudiants")} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-navy/10" />
          <div className="relative flex h-full flex-col justify-end p-6 sm:p-10">
            <p className="text-sm font-semibold text-madd">Vendre sur ESP Market</p>
            <h1 className="mt-2 max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Ta boutique, vue par tout le campus.
            </h1>
            <ul className="mt-6 grid gap-3 text-white/85 sm:grid-cols-3">
              <Perk icon={<Search size={18} />} text="On te trouve en cherchant ce que tu vends" />
              <Perk icon={<MessageCircle size={18} />} text="Les commandes arrivent sur ton WhatsApp" />
              <Perk icon={<Bell size={18} />} text="Tes clients sont prévenus quand tu rouvres" />
            </ul>
          </div>
        </div>

        <div className="p-5 sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight">Ouvre ta boutique</h2>
          <p className="mt-1 text-ink-soft">Gratuit, en 2 minutes.</p>
          <div className="mt-6">
            <ShopForm submit="Ouvrir ma boutique" onSubmit={(d) => actions.createShop(d)} />
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-white p-5">
        <p className="text-sm font-semibold text-ink-soft">Démo : entre dans une boutique existante</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {s.vendors.map((v) => (
            <button
              key={v.id}
              onClick={() => actions.login(v.id)}
              className="flex items-center gap-2 rounded-xl border border-line py-1.5 pl-1.5 pr-3 text-sm font-medium hover:border-ink-soft"
            >
              <ShopLogo vendor={v} size={28} /> {v.shopName}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Perk({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/15 text-white">{icon}</span>
      {text}
    </li>
  );
}

/* ───────────── Tableau de bord ───────────── */

function Dashboard({ vendor: v }: { vendor: Vendor }) {
  const s = useStore();
  const products = s.products.filter((p) => p.vendorId === v.id);
  const orders = products.reduce((n, p) => n + p.orders, 0);
  const views = products.reduce((n, p) => n + p.views, 0);
  const waiting = products.reduce((n, p) => n + p.waiting, 0);
  const best = [...products].sort((a, b) => b.orders - a.orders)[0];
  const online = products.filter((p) => isLive(p, v)).length;

  return (
    <div className="pb-10">
      {/* Bandeau de la boutique */}
      <div className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 pb-20 pt-6 sm:pb-24 sm:pt-8">
          <ShopLogo vendor={v} size={56} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-white/60">Bonjour {v.firstName}</p>
            <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{v.shopName}</h1>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link href={`/v/${v.slug}`} className="btn flex-1 bg-white/10 text-white hover:bg-white/20 sm:flex-none">
              <Store size={17} /> Ma boutique
            </Link>
            <Link href="/vendeur/boutique" className="btn bg-white/10 text-white hover:bg-white/20" aria-label="Modifier">
              <Pencil size={17} />
            </Link>
            <button onClick={() => actions.login(null)} className="btn bg-white/10 text-white hover:bg-white/20" aria-label="Se déconnecter">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-14 max-w-7xl px-3 sm:-mt-16 sm:px-4">
        {/* Interrupteur principal */}
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl p-5 shadow-[0_12px_40px_rgb(15_26_60/0.15)] transition-colors sm:p-6 ${
            v.selling ? "bg-white" : "bg-[#fff5f5]"
          }`}
        >
          <div className="flex items-center gap-4">
            <span className="relative flex h-3 w-3 shrink-0">
              {v.selling && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />}
              <span className={`relative inline-flex h-3 w-3 rounded-full ${v.selling ? "bg-ok" : "bg-bad"}`} />
            </span>
            <div>
              <p className="text-lg font-semibold sm:text-xl">{v.selling ? "Ta boutique est ouverte" : "Ta boutique est fermée"}</p>
              <p className="text-sm text-ink-soft">
                {v.selling ? `${online} produit${online > 1 ? "s" : ""} en vente en ce moment` : "Tes clients seront prévenus quand tu rouvres"}
              </p>
            </div>
          </div>
          <Toggle big on={v.selling} onChange={(on) => actions.setSelling(v.id, on)} label="Je vends aujourd'hui" />
        </div>

        {/* Chiffres */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={<WhatsAppIcon size={18} />} tone="bg-[#e6f8ee] text-wa-dark" value={orders} label="Commandes WhatsApp" sub="7 derniers jours" />
          <Stat icon={<Eye size={18} />} tone="bg-[#e8eefc] text-navy-2" value={views} label="Vues" sub="sur tes produits" />
          <Stat icon={<Users size={18} />} tone="bg-madd-soft text-madd-dark" value={followersOf(s, v)} label="Abonnés" sub="à ta boutique" />
          <Stat icon={<Bell size={18} />} tone="bg-[#fff4d6] text-[#a86b00]" value={waiting} label="En attente" sub="d'un produit épuisé" />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
          {/* Produits */}
          <section className="rounded-2xl bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Mes produits</h2>
                <p className="text-sm text-ink-soft">Coupe un produit quand tu n&apos;en as plus.</p>
              </div>
              <Link href="/vendeur/produit/nouveau" className="btn btn-madd">
                <Plus size={18} /> <span className="hidden sm:inline">Ajouter un produit</span>
              </Link>
            </div>

            {products.length === 0 ? (
              <Link
                href="/vendeur/produit/nouveau"
                className="mt-4 flex flex-col items-center rounded-xl border-2 border-dashed border-line p-10 text-center hover:border-madd"
              >
                <Plus size={28} className="text-madd" />
                <span className="mt-2 font-semibold">Ajoute ton premier produit</span>
                <span className="text-sm text-ink-soft">Une photo et un prix suffisent.</span>
              </Link>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => (
                  <ProductTile key={p.id} product={p} vendor={v} best={best?.id === p.id && p.orders > 0} />
                ))}
              </div>
            )}
          </section>

          <aside className="grid content-start gap-4">
            <Share vendor={v} />

            <section className="rounded-2xl bg-white p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <TrendingUp size={18} className="text-madd" /> Le campus cherche
              </h2>
              <p className="text-sm text-ink-soft">Ce que personne ne vend encore.</p>
              <ul className="mt-3 grid gap-2">
                {s.wishes.slice(0, 5).map((w) => (
                  <li key={w.id} className="flex items-center justify-between rounded-xl bg-page px-3 py-2.5 text-sm">
                    <span className="font-medium">{w.text}</span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-ink-soft">
                      {w.count} {w.count > 1 ? "demandes" : "demande"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-madd to-[#ff9a3d] p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Bientôt</p>
              <h2 className="mt-1 text-lg font-semibold">Passe en tête de l&apos;accueil</h2>
              <p className="mt-1 text-sm text-white/85">Mets ta boutique en avant pour une semaine. Gratuit pour l&apos;instant.</p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, tone, value, label, sub }: { icon: React.ReactNode; tone: string; value: number; label: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 sm:p-5">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <p className="mt-3 text-3xl font-semibold tracking-tight">{value.toLocaleString("fr-FR")}</p>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-ink-soft">{sub}</p>
    </div>
  );
}

function ProductTile({ product: p, vendor: v, best }: { product: Product; vendor: Vendor; best: boolean }) {
  const live = isLive(p, v);
  return (
    <div className={`overflow-hidden rounded-xl border transition ${p.available ? "border-line" : "border-dashed border-line bg-page/60"}`}>
      <Link href={`/vendeur/produit/${p.id}`} className="group relative block">
        <ProductImage product={p} className={`aspect-[4/3] [&_img]:transition group-hover:[&_img]:scale-105 ${p.available ? "" : "[&_img]:opacity-50 [&_img]:grayscale"}`} />
        {best && <span className="absolute left-2 top-2 rounded-md bg-navy px-2 py-1 text-xs font-semibold text-white">Ton n°1</span>}
        <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-white/90 opacity-0 transition group-hover:opacity-100">
          <Pencil size={15} />
        </span>
      </Link>
      <div className="p-3">
        <Link href={`/vendeur/produit/${p.id}`} className="block truncate font-medium hover:text-madd-dark">
          {p.name}
        </Link>
        <div className="mt-0.5 flex items-baseline justify-between gap-2">
          <Price value={p.price} className="text-base" />
          <span className="text-xs text-ink-soft">{p.orders} commandes</span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className={`text-sm font-medium ${live ? "text-ok" : "text-ink-soft"}`}>
            {p.available ? (v.selling ? "En vente" : "Boutique fermée") : p.waiting > 0 ? `${p.waiting} en attente` : "Épuisé"}
          </span>
          <Toggle on={p.available} onChange={(on) => actions.setAvailable(p.id, on)} label={`${p.name} disponible`} />
        </div>
      </div>
    </div>
  );
}

function Share({ vendor: v }: { vendor: Vendor }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/v/${v.slug}` : `/v/${v.slug}`;
  return (
    <section className="rounded-2xl bg-white p-5">
      <h2 className="font-semibold">Partage ta boutique</h2>
      <p className="text-sm text-ink-soft">Un lien à mettre dans tes groupes et ton statut.</p>
      <button
        onClick={() => {
          navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="mt-3 flex w-full items-center gap-2 rounded-xl bg-page px-3 py-2.5 text-left text-sm hover:bg-line"
      >
        <span className="min-w-0 flex-1 truncate text-ink-soft">{url.replace(/^https?:\/\//, "")}</span>
        {copied ? <Check size={16} className="text-ok" /> : <Copy size={16} />}
      </button>
      <a className="btn btn-wa mt-2 w-full" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${v.shopName} est sur ESP Market : ${url}`)}`}>
        <WhatsAppIcon size={18} /> Partager sur WhatsApp
      </a>
    </section>
  );
}

export { formatPrice };
