import { requestNow } from "@/lib/server/now";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Bell, Eye, MessageCircle, Pencil, Plus, Search, ShieldCheck, Store, TrendingUp, Users } from "lucide-react";
import { createShop, requestVerification } from "@/app/actions/shop";
import { isLive, lowStock } from "@/lib/catalog";
import { getMyShop, getViewer, getWishes } from "@/lib/data";
import type { Viewer } from "@/lib/types";
import { Price, ProductImage, ShopLogo } from "@/components/ProductCard";
import { ShopForm } from "@/components/ShopForm";
import { AvailableToggle, SellingToggle, SoldOneButton } from "@/components/SellerControls";
import { ShareButton } from "@/components/ShareButton";
import { VerificationForm } from "./VerificationForm";
import { WhatsAppIcon } from "@/components/icons";
import { Jaay } from "@/components/Jaay";

export const metadata: Metadata = { title: "Espace vendeur", robots: { index: false } };

export default function SellerPage({ searchParams }: PageProps<"/vendeur">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl px-4 py-6" aria-busy="true"><div className="skeleton h-40 rounded-2xl" /></div>}>
      <SellerView searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerView({ searchParams }: { searchParams: PageProps<"/vendeur">["searchParams"] }) {
  const sp = await searchParams;
  const viewer = await getViewer();
  if (!viewer) return <Landing />;
  if (viewer.status === "suspended") return <Suspended viewer={viewer} />;
  const shop = await getMyShop(viewer);
  if (!shop) return <Onboarding viewer={viewer} closed={sp.fermee === "1"} />;
  return <Dashboard viewer={viewer} shop={shop} />;
}

function Perk({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/15 text-white" aria-hidden="true">
        {icon}
      </span>
      {text}
    </li>
  );
}

function Intro({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-8">
      <div className="grid overflow-hidden rounded-2xl bg-white lg:grid-cols-[1.05fr_1fr]">
        <div className="relative min-h-[240px] overflow-hidden bg-navy text-white">
          <Image src="/demo/etudiants.webp" alt="" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/70 to-navy/20" />
          <div className="relative flex h-full flex-col justify-end p-6 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-madd">Vendre sur ESP Market</p>
            <h1 className="mt-2 max-w-md text-3xl font-bold leading-[1.08] tracking-tight sm:text-5xl">Ta boutique, vue par tout le campus.</h1>
            <ul className="mt-6 grid gap-3 text-white/90 sm:grid-cols-3">
              <Perk icon={<Search size={18} />} text="On te trouve en cherchant ce que tu vends" />
              <Perk icon={<MessageCircle size={18} />} text="Les acheteurs t'écrivent sur ton WhatsApp" />
              <Perk icon={<Bell size={18} />} text="Tes clients en attente sont prévenus quand tu remets un produit" />
            </ul>
          </div>
        </div>
        <div className="p-5 sm:p-10">{children}</div>
      </div>
    </div>
  );
}

function Landing() {
  return (
    <Intro>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Ouvre ta boutique</h2>
          <p className="mt-1 text-ink-soft">Gratuit. Connecte-toi avec ton e-mail : on t&apos;envoie un code, pas de mot de passe.</p>
        </div>
        <Jaay pose="coucou" className="-mb-2 w-20 shrink-0 sm:w-24" alt="" />
      </div>
      <Link href="/connexion?next=/vendeur" className="btn btn-madd mt-6 w-full py-3.5">
        Commencer
      </Link>
      <p className="mt-4 text-sm text-ink-soft">
        Pour la confiance de tous, chaque boutique est vérifiée : automatiquement avec une adresse e-mail de l&apos;école, sinon par l&apos;équipe.
      </p>
    </Intro>
  );
}

function Suspended({ viewer }: { viewer: Viewer }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="box p-6">
        <h1 className="text-xl font-bold">Ton compte est suspendu</h1>
        <p className="mt-2 text-ink-soft">{viewer.suspendedReason ? `Motif : ${viewer.suspendedReason}` : "La modération a suspendu ton compte."}</p>
        <p className="mt-2 text-sm">
          Tu peux contester cette décision en écrivant à l&apos;équipe (voir{" "}
          <Link href="/mentions-legales" className="underline">
            contact
          </Link>
          ). Ta boutique n&apos;est plus visible en attendant.
        </p>
      </div>
    </div>
  );
}

function Onboarding({ viewer, closed }: { viewer: Viewer; closed: boolean }) {
  return (
    <Intro>
      {closed && <p role="status" className="mb-4 rounded-xl bg-page px-4 py-3 text-sm">Ta boutique est fermée. Ses données seront supprimées dans 30 jours.</p>}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Ouvre ta boutique</h2>
          <p className="mt-1 text-ink-soft">2 minutes. Tu pourras tout modifier ensuite.</p>
        </div>
        <Jaay pose="coucou" className="-mb-2 w-20 shrink-0 sm:w-24" alt="" />
      </div>
      {!viewer.espVerified && (
        <p className="mt-4 rounded-xl bg-[#e8eefc] px-4 py-3 text-sm text-navy-2">
          Ton adresse e-mail n&apos;est pas une adresse de l&apos;école : ta boutique sera visible après validation par l&apos;équipe (en général sous 24 h).
        </p>
      )}
      <div className="mt-6">
        <ShopForm submit="Ouvrir ma boutique" action={createShop} withConsent />
      </div>
    </Intro>
  );
}

async function Dashboard({ viewer, shop }: { viewer: Viewer; shop: NonNullable<Awaited<ReturnType<typeof getMyShop>>> }) {
  const { vendor: v, products } = shop;
  const wishes = await getWishes(5);
  const now = await requestNow();
  const contacts = products.reduce((n, p) => n + p.week.contacts, 0);
  const views = products.reduce((n, p) => n + p.week.views, 0);
  const waiting = products.reduce((n, p) => n + p.waiting, 0);
  const online = products.filter((p) => isLive(p, v, now)).length;

  return (
    <div className="pb-10">
      <div className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 pb-20 pt-6 sm:pb-24 sm:pt-8">
          <ShopLogo vendor={v} size={56} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-white/75">Bonjour {v.firstName}</p>
            <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{v.shopName}</h1>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link href={`/v/${v.slug}`} className="btn flex-1 bg-white/10 text-white hover:bg-white/20 sm:flex-none">
              <Store size={17} aria-hidden="true" /> Ma boutique
            </Link>
            <Link href="/vendeur/boutique" className="btn bg-white/10 text-white hover:bg-white/20">
              <Pencil size={17} aria-hidden="true" /> <span className="sr-only sm:not-sr-only">Modifier</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-14 grid max-w-7xl gap-4 px-3 sm:-mt-16 sm:px-4">
        {v.status === "pending" && (
          <div className="rounded-2xl bg-[#fff4d6] p-5 text-[#5c3d00] shadow-[var(--shadow-card)]">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldCheck size={18} aria-hidden="true" /> Boutique en attente de validation
            </p>
            <p className="mt-1 text-sm">Pour l&apos;instant, toi seul la vois. Prépare tes produits : ils apparaîtront dès la validation.</p>
            {!viewer.espVerified && (
              <div className="mt-3">
                {viewer.verificationRequested ? (
                  <p className="text-sm font-medium">Demande de vérification envoyée. L&apos;équipe te répond au plus vite.</p>
                ) : (
                  <VerificationForm action={requestVerification} />
                )}
              </div>
            )}
          </div>
        )}
        {v.status === "suspended" && (
          <div className="rounded-2xl bg-[#ffe3e6] p-5 text-[#7a1020]">
            <p className="font-semibold">Boutique suspendue par la modération</p>
            {shop.statusReason && <p className="mt-1 text-sm">Motif : {shop.statusReason}</p>}
            <p className="mt-1 text-sm">Elle n&apos;est plus visible. Pour contester, écris à l&apos;équipe (voir mentions légales).</p>
          </div>
        )}

        <div className={`flex items-center justify-between gap-4 rounded-2xl p-5 shadow-[0_12px_40px_rgb(15_26_60/0.15)] sm:p-6 ${v.selling ? "bg-white" : "bg-[#fff5f5]"}`}>
          <div className="flex items-center gap-4">
            <span className={`h-3 w-3 shrink-0 rounded-full ${v.selling ? "bg-ok" : "bg-bad"}`} aria-hidden="true" />
            <div>
              <p className="text-lg font-semibold sm:text-xl">{v.selling ? "Tu vends aujourd'hui" : "Boutique en pause"}</p>
              <p className="text-sm text-ink-soft">
                {v.selling ? `${online} produit${online > 1 ? "s" : ""} commandable${online > 1 ? "s" : ""} en ce moment` : "Tes clients en attente seront prévenus quand tu rouvres"}
              </p>
            </div>
          </div>
          <SellingToggle on={v.selling} />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={<WhatsAppIcon size={18} />} tone="bg-[#e6f8ee] text-wa-dark" value={contacts} label="Contacts WhatsApp" sub="7 derniers jours (clics, pas des ventes)" />
          <Stat icon={<Eye size={18} />} tone="bg-[#e8eefc] text-navy-2" value={views} label="Visiteurs" sub="7 derniers jours, sur tes fiches" />
          <Stat icon={<Users size={18} />} tone="bg-madd-soft text-madd-dark" value={v.followers} label="Abonnés" sub="à ta boutique" />
          <Stat icon={<Bell size={18} />} tone="bg-[#fff4d6] text-[#8a5800]" value={waiting} label="En attente" sub="d'un produit indisponible" />
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <section className="rounded-2xl bg-white p-4 shadow-[var(--shadow-card)] sm:p-5" aria-labelledby="mes-produits">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="mes-produits" className="text-lg font-semibold tracking-tight">
                  Mes produits
                </h2>
                <p className="text-sm text-ink-soft">Coupe un produit quand tu n&apos;en as plus.</p>
              </div>
              <Link href="/vendeur/produit/nouveau" className="btn btn-madd">
                <Plus size={18} aria-hidden="true" /> <span className="sr-only sm:not-sr-only">Ajouter un produit</span>
              </Link>
            </div>

            {products.length === 0 ? (
              <Link href="/vendeur/produit/nouveau" className="mt-4 flex flex-col items-center rounded-xl border-2 border-dashed border-line p-10 text-center hover:border-madd hover:bg-madd-soft/40">
                <Jaay pose="bravo" className="w-28" alt="" />
                <span className="mt-2 font-semibold">Ajoute ton premier produit</span>
                <span className="text-sm text-ink-soft">Une photo et un prix suffisent.</span>
              </Link>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => {
                  const live = isLive(p, v, now);
                  return (
                    <li key={p.id} className={`overflow-hidden rounded-xl border bg-white ${p.available ? "border-line" : "border-dashed border-line bg-page/60"}`}>
                      <Link href={`/vendeur/produit/${p.id}`} className="group relative block" aria-label={`Modifier ${p.name}`}>
                        <ProductImage path={p.imagePath} name="" dim={!p.available} sizes="300px" className="aspect-[4/3]" />
                        {p.hidden && <span className="absolute left-2 top-2 rounded-md bg-bad px-2 py-1 text-xs font-semibold text-white">Masqué par la modération</span>}
                      </Link>
                      <div className="p-3">
                        <Link href={`/vendeur/produit/${p.id}`} className="block truncate font-medium hover:text-madd-dark">
                          {p.name}
                        </Link>
                        <div className="mt-0.5 flex items-baseline justify-between gap-2">
                          <Price value={p.price} className="text-base" />
                          <span className="text-xs text-ink-soft">{p.week.contacts} contact{p.week.contacts > 1 ? "s" : ""} / 7 j</span>
                        </div>
                        {p.hidden && p.hiddenReason && <p className="mt-1 text-xs text-bad">Motif : {p.hiddenReason}</p>}
                        {p.stock !== null && (
                          <p className={`mt-1 text-xs ${lowStock(p) ? "text-bad" : "text-ink-soft"}`}>
                            Stock : {p.stock}
                            {!p.stockFresh && " (pas mis à jour depuis 24 h, il n'est plus affiché aux clients)"}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                          <span className={`text-sm font-medium ${live ? "text-ok" : "text-ink-soft"}`}>
                            {live ? "En vente" : !p.available ? (p.waiting > 0 ? `${p.waiting} en attente` : "Indisponible") : !v.selling ? "Boutique en pause" : p.until ? "Heure dépassée" : "Pas encore visible"}
                          </span>
                          <div className="flex items-center gap-1">
                            {p.stock !== null && p.stock > 0 && <SoldOneButton id={p.id} name={p.name} />}
                            <AvailableToggle id={p.id} on={p.available} name={p.name} />
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className="grid content-start gap-4">
            <section className="rounded-2xl bg-white p-5 shadow-[var(--shadow-card)]">
              <h2 className="font-semibold">Partage ta boutique</h2>
              <p className="text-sm text-ink-soft">Un lien à mettre dans tes groupes et ton statut WhatsApp.</p>
              <div className="mt-3">
                <ShareButton url={`/v/${v.slug}`} title={`${v.shopName} sur ESP Market`} className="btn btn-wa w-full" />
              </div>
            </section>

            <section className="rounded-2xl bg-white p-5" aria-labelledby="campus-cherche">
              <h2 id="campus-cherche" className="flex items-center gap-2 font-semibold">
                <TrendingUp size={18} className="text-madd-dark" aria-hidden="true" /> Le campus cherche
              </h2>
              <p className="text-sm text-ink-soft">Ce que des étudiants ont demandé et que personne ne vend encore.</p>
              {wishes.length ? (
                <ul className="mt-3 grid gap-2">
                  {wishes.map((w) => (
                    <li key={w.id} className="flex items-center justify-between gap-2 rounded-xl bg-page px-3 py-2.5 text-sm">
                      <span className="font-medium">{w.text}</span>
                      <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-ink-soft">
                        {w.count} {w.count > 1 ? "demandes" : "demande"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-soft">Pas encore de demande. Elles arrivent quand une recherche ne donne rien.</p>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, tone, value, label, sub }: { icon: React.ReactNode; tone: string; value: number; label: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`} aria-hidden="true">
        {icon}
      </span>
      <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">{value.toLocaleString("fr-FR")}</p>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-ink-soft">{sub}</p>
    </div>
  );
}
