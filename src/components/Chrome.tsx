"use client";

import Link from "next/link";
import { ThemeButton } from "./ThemeButton";
import { useSearchParams } from "next/navigation";
import { Bell, Home, LayoutGrid, MessageCircle, Package, Store, User } from "lucide-react";
import { CATEGORIES, isOpen } from "@/lib/catalog";
import { usePath } from "@/lib/path";
import { useStore } from "@/lib/store";
import { Logo } from "./Logo";
import { Garland, NoelBar, useNoel } from "./Noel";
import { Objet } from "./Objet";
import { SearchBar } from "./SearchBar";

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span key={n} className="count absolute -right-2 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-madd px-1 text-[11px] font-bold leading-none text-navy">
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
    messages: s.threads.reduce((n, t) => n + t.unread, 0),
    chat: s.chat,
    user: s.user,
  };
}

export function Header() {
  return <Bar path={usePath()} q={useSearchParams()} />;
}

/** Avant de connaître l'adresse exacte : le même en-tête, pour que la page ne bouge pas. */
export function HeaderShell() {
  return <Bar path="/" q={new URLSearchParams()} />;
}

function Bar({ path, q }: { path: string; q: { get(name: string): string | null } }) {
  const noel = useNoel();
  const c = useCounts();
  const onSearch = path.startsWith("/recherche");
  const cat = onSearch ? q.get("cat") : null;
  const dispo = onSearch && q.get("dispo") === "1";
  const work = path.startsWith("/vendeur") || path.startsWith("/admin") || path.startsWith("/messages");
  const icons = [
    ...(c.chat ? [{ href: "/messages", label: "Messages", icon: MessageCircle, obj: "messages", n: c.messages }] : []),
    { href: "/suivis", label: "Suivis", icon: Bell, obj: "suivis", n: c.unread },
    { href: "/commandes", label: "Commandes", icon: Package, obj: "commandes", n: c.orders },
    { href: "/vendeur", label: "Vendre", icon: Store, obj: "vendre", n: c.toAnswer },
    { href: c.user ? "/compte" : "/connexion", label: c.user ? c.user.name || "Compte" : "Connexion", icon: User, obj: "compte", n: 0 },
  ];
  // Sur téléphone, le reste est en bas.
  const icon = (href: string) => (/^\/(messages|compte|connexion)/.test(href) ? "flex" : "hidden sm:flex");
  const tab = (on: boolean) => `${noel ? "drop inline-flex items-center gap-1.5 " : ""}shrink-0 border-b-2 py-2 ${on ? "border-madd font-semibold" : "border-transparent text-ink-soft hover:text-ink"}`;
  return (
    <header className={`sticky top-0 z-40 ${noel ? "noel-bar" : "border-b border-line bg-paper"}`}>
      {noel && <NoelBar scene={!work} />}
      <div className="wrap flex flex-wrap items-center gap-x-3 sm:gap-x-6 gap-y-2.5 pb-2 pt-3">
        <Link href="/" aria-label="ESP Market, accueil" className="shrink-0">
          <Logo size={noel ? 40 : 34} noel={noel} />
        </Link>
        {/* Dans une discussion, sur téléphone, la place va aux messages. */}
        <div className={`order-last w-full md:order-none md:block md:w-auto md:min-w-0 md:flex-1 ${path.startsWith("/messages/") ? "hidden" : ""}`}>
          <SearchBar key={q.get("q") ?? ""} initial={onSearch ? (q.get("q") ?? "") : ""} />
        </div>
        <nav aria-label="Mon espace" className="ml-auto flex items-center gap-3 text-xs sm:gap-5 md:ml-0">
          {icons.map(({ href, label, icon: Icon, obj, n }, i) => (
            <Link key={href} href={href} className={`tilt flex-col items-center gap-0.5 hover:text-madd-dark ${icon(href)} ${path.startsWith(href) ? "font-semibold" : ""}`}>
              <span className="drop relative" style={{ "--i": i } as React.CSSProperties}>
                {noel ? <Objet n={obj} /> : <Icon size={22} strokeWidth={1.8} />}
                <Badge n={n} />
              </span>
              <span className="max-w-16 truncate sm:max-w-20">{label}</span>
            </Link>
          ))}
          <ThemeButton noel={noel} />
        </nav>
      </div>
      {!work && (
        <nav aria-label="Catégories" className="no-scrollbar wrap flex gap-5 overflow-x-auto text-[15px]">
          <Link href="/recherche?dispo=1" className={tab(dispo)}>
            {noel && <Objet n="dispo" size={24} />}
            Dispo maintenant
          </Link>
          {CATEGORIES.map((x, i) => (
            <Link key={x.id} href={`/recherche?cat=${x.id}`} className={tab(cat === x.id)} style={{ "--i": i + 1 } as React.CSSProperties}>
              {noel && <Objet n={x.id} size={24} />}
              {x.label}
            </Link>
          ))}
        </nav>
      )}
      {!work && <Garland />}
    </header>
  );
}

/** Onglets en bas sur téléphone. */
export function BottomNav() {
  const noel = useNoel();
  const path = usePath();
  const c = useCounts();
  if (/^\/(p|messages)\/./.test(path)) return null; // la fiche produit et la discussion ont leur propre barre
  const items = [
    { href: "/", label: "Accueil", icon: Home, obj: "sapin", on: path === "/", n: 0 },
    { href: "/recherche", label: "Catalogue", icon: LayoutGrid, obj: "cadeau", on: path.startsWith("/recherche"), n: 0 },
    { href: "/commandes", label: "Commandes", icon: Package, obj: "commandes", on: path.startsWith("/commandes"), n: c.orders },
    { href: "/suivis", label: "Suivis", icon: Bell, obj: "suivis", on: path.startsWith("/suivis"), n: c.unread },
    { href: "/vendeur", label: "Vendre", icon: Store, obj: "vendre", on: path.startsWith("/vendeur"), n: c.toAnswer },
  ];
  return (
    <nav aria-label="Navigation" className="bottom-tabs fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] sm:hidden">
      {items.map(({ href, label, icon: Icon, obj, on, n }) => (
        <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>
          <span className={`relative ${on ? "tab-on" : ""}`}>
            {noel ? <Objet n={obj} size={26} /> : <Icon size={22} strokeWidth={on ? 2.3 : 1.8} className={on ? "text-madd" : ""} />}
            <Badge n={n} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
