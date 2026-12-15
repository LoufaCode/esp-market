"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Home, LayoutGrid, Store, X } from "lucide-react";
import { useStore, actions } from "@/lib/store";
import { CATEGORIES, formatPrice } from "@/lib/catalog";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";
import { ProductImage } from "./ProductCard";

export function Header() {
  const path = usePathname();
  const s = useStore();
  const q = useSearchParams();
  const seller = path.startsWith("/vendeur");
  const onSearch = path.startsWith("/recherche");
  const cat = onSearch ? q.get("cat") : null;
  const dispo = onSearch && q.get("dispo") === "1";
  const chip = (on: boolean) =>
    `relative shrink-0 rounded-md px-2.5 py-1 transition-colors duration-200 hover:bg-white/10 hover:text-white after:absolute after:inset-x-2.5 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-madd after:transition-transform after:duration-300 ${
      on ? "font-semibold text-white after:scale-x-100" : "after:scale-x-0"
    }`;
  return (
    <header className="site-header sticky top-0 z-40" suppressHydrationWarning>
      <div className="relative z-10 bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link href="/" aria-label="ESP Market, accueil" className="shrink-0">
            <Logo size={32} light />
          </Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <SearchBar key={path} />
          </div>
          <nav className="ml-auto flex items-center gap-1 text-sm md:ml-0">
            <Link href="/suivis" className="relative flex items-center gap-2 rounded-lg px-3 py-2 transition-colors hover:bg-white/10">
              <Heart size={20} />
              <span className="hidden sm:inline">Mes suivis</span>
              {s.inbox.length > 0 && (
                <span key={s.inbox.length} className="pop absolute left-6 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-madd px-1 text-[10px] font-bold">
                  {s.inbox.length}
                </span>
              )}
            </Link>
            <Link href="/vendeur" className={`flex items-center gap-2 rounded-lg px-3 py-2 transition-colors hover:bg-white/10 ${seller ? "text-madd" : ""}`}>
              <Store size={20} />
              <span className="hidden sm:inline">Vendre</span>
            </Link>
          </nav>
        </div>
      </div>
      {!seller && (
        <div className="cat-strip bg-navy-2 text-sm text-white/75">
          <div>
            <nav className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2.5 pb-2 pt-1.5">
              <Link href="/recherche" className={chip(onSearch && !cat && !dispo)}>
                Tout
              </Link>
              <Link href="/recherche?dispo=1" className={chip(dispo)}>
                <span className="mr-1.5 inline-block h-1.5 w-1.5 translate-y-[-2px] rounded-full bg-[#3ddc84] shadow-[0_0_0_3px_rgb(61_220_132/0.25)]" />
                Dispo maintenant
              </Link>
              {CATEGORIES.map((c) => (
                <Link key={c.id} href={`/recherche?cat=${c.id}`} className={chip(cat === c.id)}>
                  {c.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}

export function HeaderShell() {
  return (
    <header className="sticky top-0 z-40 bg-navy">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center px-4">
        <Logo size={32} light />
      </div>
    </header>
  );
}

/** Onglets en bas sur téléphone. */
export function BottomNav() {
  const path = usePathname();
  const s = useStore();
  if (path.startsWith("/p/")) return null; // la fiche produit a sa propre barre « Commander »
  const items = [
    { href: "/", label: "Accueil", icon: Home, on: path === "/" },
    { href: "/recherche", label: "Catégories", icon: LayoutGrid, on: path.startsWith("/recherche") },
    { href: "/suivis", label: "Suivis", icon: Heart, on: path.startsWith("/suivis"), badge: s.inbox.length },
    { href: "/vendeur", label: "Vendre", icon: Store, on: path.startsWith("/vendeur") },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg sm:hidden">
      {items.map(({ href, label, icon: Icon, on, badge }) => (
        <Link
          key={href}
          href={href}
          className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${on ? "text-madd" : "text-ink-soft"}`}
        >
          <span className={`absolute top-0 h-0.5 w-8 rounded-full bg-madd transition-transform duration-300 ${on ? "scale-x-100" : "scale-x-0"}`} />
          <Icon size={22} className={`transition-transform duration-300 ${on ? "-translate-y-0.5 scale-110" : ""}`} />
          {label}
          {!!badge && (
            <span className="absolute right-[28%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-madd px-1 text-[10px] text-white">
              {badge}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

/** Un produit attendu est de nouveau disponible. */
export function BackInStock() {
  const s = useStore();
  const path = usePathname();
  const id = s.inbox[0];
  const pr = s.products.find((p) => p.id === id);
  if (!pr || path.startsWith("/vendeur") || path.startsWith("/p/")) return null;
  return (
    <div key={pr.id} className="toast-in fixed bottom-20 right-3 z-50 flex w-[min(92vw,360px)] items-center gap-3 rounded-2xl bg-white p-2.5 shadow-[0_10px_40px_rgb(15_26_60/0.25)] sm:bottom-6">
      <ProductImage product={pr} className="h-14 w-14 shrink-0 rounded-xl" />
      <Link href={`/p/${pr.id}`} onClick={() => actions.dismissInbox(pr.id)} className="min-w-0 flex-1 text-sm">
        <p className="text-xs font-semibold text-ok">De nouveau disponible</p>
        <p className="truncate font-semibold">{pr.name}</p>
        <p className="text-ink-soft">{formatPrice(pr.price)}</p>
      </Link>
      <button onClick={() => actions.dismissInbox(pr.id)} className="rounded-lg p-1.5 hover:bg-page" aria-label="Fermer">
        <X size={16} />
      </button>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-12 bg-navy pb-20 text-sm text-white/60 sm:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={26} light />
          <span>Le marché des étudiants de l&apos;ESP</span>
        </div>
        <div className="flex gap-5">
          <Link href="/vendeur" className="link-draw transition-colors hover:text-white">
            Vendre sur ESP Market
          </Link>
          <Link href="/credits" className="link-draw transition-colors hover:text-white">
            Crédits photos
          </Link>
          <button onClick={() => actions.reset()} className="link-draw transition-colors hover:text-white">
            Réinitialiser la démo
          </button>
        </div>
      </div>
    </footer>
  );
}
