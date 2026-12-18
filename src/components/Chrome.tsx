"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Bell, Home, LayoutGrid, Package, Store, User } from "lucide-react";
import { CATEGORIES, isOpen } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -right-2 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-madd px-1 text-[11px] font-bold leading-none text-navy">
      {n > 9 ? "9+" : n}
    </span>
  );
}

function useCounts() {
  const s = useStore();
  return {
    unread: s.notices.filter((n) => !n.read).length,
    orders: s.orders.filter(isOpen).length,
    toAnswer: s.shopOrders.filter((o) => o.status === "sent").length,
    user: s.user,
  };
}

export function Header() {
  const path = usePathname();
  const q = useSearchParams();
  const c = useCounts();
  const onSearch = path.startsWith("/recherche");
  const cat = onSearch ? q.get("cat") : null;
  const dispo = onSearch && q.get("dispo") === "1";
  const work = path.startsWith("/vendeur") || path.startsWith("/admin");
  const icons = [
    { href: "/suivis", label: "Suivis", icon: Bell, n: c.unread },
    { href: "/commandes", label: "Commandes", icon: Package, n: c.orders },
    { href: "/vendeur", label: "Vendre", icon: Store, n: c.toAnswer },
    { href: c.user ? "/compte" : "/connexion", label: c.user ? c.user.name || "Compte" : "Connexion", icon: User, n: 0 },
  ];
  const tab = (on: boolean) => `shrink-0 border-b-2 py-2 ${on ? "border-madd font-semibold" : "border-transparent text-ink-soft hover:text-ink"}`;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2.5 pb-2 pt-3">
        <Link href="/" aria-label="ESP Market, accueil" className="shrink-0">
          <Logo size={34} />
        </Link>
        <div className="order-last w-full md:order-none md:w-auto md:flex-1">
          <SearchBar key={q.get("q") ?? ""} initial={onSearch ? (q.get("q") ?? "") : ""} />
        </div>
        <nav aria-label="Mon espace" className="ml-auto flex items-center gap-5 text-xs md:ml-0">
          {icons.map(({ href, label, icon: Icon, n }, i) => (
            <Link key={href} href={href} className={`flex-col items-center gap-0.5 hover:text-madd-dark ${i === 3 ? "flex" : "hidden sm:flex"} ${path.startsWith(href) ? "font-semibold" : ""}`}>
              <span className="relative">
                <Icon size={22} strokeWidth={1.8} />
                <Badge n={n} />
              </span>
              <span className="max-w-20 truncate">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
      {!work && (
        <nav aria-label="Catégories" className="no-scrollbar wrap flex gap-5 overflow-x-auto text-sm">
          <Link href="/recherche?dispo=1" className={tab(dispo)}>
            Dispo maintenant
          </Link>
          {CATEGORIES.map((x) => (
            <Link key={x.id} href={`/recherche?cat=${x.id}`} className={tab(cat === x.id)}>
              {x.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function HeaderShell() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex h-[103px] items-start pt-3">
        <Logo size={34} />
      </div>
    </header>
  );
}

/** Onglets en bas sur téléphone. */
export function BottomNav() {
  const path = usePathname();
  const c = useCounts();
  if (path.startsWith("/p/")) return null; // la fiche produit a sa propre barre « Commander »
  const items = [
    { href: "/", label: "Accueil", icon: Home, on: path === "/", n: 0 },
    { href: "/recherche", label: "Catalogue", icon: LayoutGrid, on: path.startsWith("/recherche"), n: 0 },
    { href: "/commandes", label: "Commandes", icon: Package, on: path.startsWith("/commandes"), n: c.orders },
    { href: "/suivis", label: "Suivis", icon: Bell, on: path.startsWith("/suivis"), n: c.unread },
    { href: "/vendeur", label: "Vendre", icon: Store, on: path.startsWith("/vendeur"), n: c.toAnswer },
  ];
  return (
    <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
      {items.map(({ href, label, icon: Icon, on, n }) => (
        <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>
          <span className="relative">
            <Icon size={22} strokeWidth={on ? 2.3 : 1.8} className={on ? "text-madd" : ""} />
            <Badge n={n} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line pb-20 text-sm text-ink-soft sm:pb-0">
      <div className="wrap flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <Logo size={28} />
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/vendeur" className="hover:underline">
            Vendre sur ESP Market
          </Link>
          <Link href="/confidentialite" className="hover:underline">
            Tes données
          </Link>
          <Link href="/credits" className="hover:underline">
            Crédits photos
          </Link>
        </div>
      </div>
    </footer>
  );
}
