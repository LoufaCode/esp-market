"use client";

import Link from "next/link";
import { ThemeButton } from "./ThemeButton";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Bell, Home, LayoutGrid, MessageCircle, Package, Store, User } from "lucide-react";
import { CATEGORIES, isOpen } from "@/lib/catalog";
import { usePath } from "@/lib/path";
import { useStore } from "@/lib/store";
import { Avatar } from "./Avatar";
import { BackButton } from "./BackButton";
import { Logo } from "./Logo";
import { Garland, NoelBar, useNoel } from "./Noel";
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
    shop: !!s.shop,
  };
}

export function Header() {
  return <Bar path={usePath()} q={useSearchParams()} />;
}

/** Avant de connaître l'adresse exacte : le même en-tête, pour que la page ne bouge pas. */
export function HeaderShell() {
  return <Bar path="" q={new URLSearchParams()} />;
}

function Bar({ path, q }: { path: string; q: { get(name: string): string | null } }) {
  const noel = useNoel();
  const c = useCounts();
  const onSearch = path.startsWith("/recherche");
  const cat = onSearch ? q.get("cat") : null;
  const dispo = onSearch && !cat && q.get("dispo") === "1";
  const all = onSearch && !cat && !dispo && !q.get("q");
  const work = path.startsWith("/vendeur") || path.startsWith("/admin") || path.startsWith("/messages");
  const icons = [
    ...(c.chat ? [{ href: "/messages", label: "Messages", icon: MessageCircle, n: c.messages }] : []),
    { href: "/suivis", label: "Suivis", icon: Bell, n: c.unread },
    { href: "/commandes", label: "Commandes", icon: Package, n: c.orders },
    { href: c.user ? "/compte" : "/connexion", label: c.user ? c.user.name || "Compte" : "Connexion", icon: User, n: 0 },
  ];
  // Sur téléphone, le reste est en bas.
  const icon = (href: string) => (/^\/(messages|compte|connexion)/.test(href) ? "flex" : "hidden sm:flex");
  const tab = (on: boolean) => `${noel ? "drop " : ""}flex min-h-11 shrink-0 items-center border-b-2 ${on ? "border-madd font-semibold" : "border-transparent text-ink-soft hover:text-ink"}`;
  return (
    <header className={`sticky top-0 z-40 ${noel ? "noel-bar" : "border-b border-line bg-paper"}`}>
      {noel && <NoelBar />}
      <div className="wrap flex flex-wrap items-center gap-x-3 sm:gap-x-6 gap-y-2.5 pb-2 pt-3">
        <Link href="/" aria-label="ESPmarket, accueil" className="shrink-0">
          <Logo size={noel ? 40 : 34} noel={noel} />
        </Link>
        {/* Dans une discussion, sur téléphone, la place va aux messages. */}
        <div className={`order-last w-full items-center gap-1 md:order-none md:flex md:w-auto md:min-w-0 md:flex-1 ${path.startsWith("/messages/") ? "hidden" : "flex"}`}>
          <BackButton path={path} />
          <div className="min-w-0 flex-1">
            <SearchBar key={q.get("q") ?? ""} initial={onSearch ? (q.get("q") ?? "") : ""} />
          </div>
        </div>
        <nav aria-label="Mon espace" className="ml-auto flex items-center gap-1.5 text-xs sm:gap-3 md:ml-0 lg:gap-4">
          {icons.map(({ href, label, icon: Icon, n }, i) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} className={`tilt min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 hover:text-madd-dark ${icon(href)} ${path.startsWith(href) ? "font-semibold" : ""}`}>
              <span className="drop relative" style={{ "--i": i } as React.CSSProperties}>
                {href === "/compte" && c.user?.photo ? <Avatar name={c.user.name} photo={c.user.photo} size={24} /> : <Icon size={22} strokeWidth={1.8} />}
                <Badge n={n} />
              </span>
              <span className="max-w-16 truncate sm:max-w-20">{label}</span>
            </Link>
          ))}
          <ThemeButton />
          {/* Sur téléphone, « Vendre » est dans la barre du bas. */}
          <Link href="/vendeur" aria-current={path.startsWith("/vendeur") ? "page" : undefined} className="sell-cta btn btn-madd btn-sm relative hidden text-sm sm:inline-flex">
            <Store size={18} aria-hidden="true" />
            {c.shop ? "Ma boutique" : "Vendre"}
            {c.toAnswer > 0 && (
              <span className="count absolute -right-1.5 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-navy px-1 text-[11px] font-bold leading-none text-white">
                <span className="sr-only">Commandes à traiter : </span>
                {c.toAnswer > 9 ? "9+" : c.toAnswer}
              </span>
            )}
          </Link>
        </nav>
      </div>
      {!work && (
        <Tabs on={`${path}?${q}`}>
          <Link href="/recherche" aria-current={all ? "page" : undefined} className={tab(all)}>
            Catalogue
          </Link>
          <Link href="/recherche?dispo=1" aria-current={dispo ? "page" : undefined} className={tab(dispo)}>
            Dispo maintenant
          </Link>
          {CATEGORIES.map((x, i) => (
            <Link key={x.id} href={`/recherche?cat=${x.id}`} aria-current={cat === x.id ? "page" : undefined} className={tab(cat === x.id)} style={{ "--i": i + 1 } as React.CSSProperties}>
              {x.label}
            </Link>
          ))}
        </Tabs>
      )}
      {/* À l'accueil seulement : ailleurs, elle passait devant les titres et les filtres. */}
      {path === "/" && <Garland />}
    </header>
  );
}

/** Les rayons sur une ligne. S'il en reste à droite, le bord s'efface : on voit que ça continue. */
function Tabs({ on, children }: { on: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      el.toggleAttribute("data-left", el.scrollLeft > 4);
      el.toggleAttribute("data-right", el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    const now = el.querySelector<HTMLElement>("[aria-current]");
    // Le rayon ouvert reste visible, sans faire bouger la page.
    if (now) el.scrollLeft = Math.max(0, now.offsetLeft - (el.clientWidth - now.offsetWidth) / 2);
    read();
    const size = new ResizeObserver(read);
    size.observe(el);
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", read);
    };
  }, [on]);
  return (
    <nav ref={ref} aria-label="Catégories" className="tabs no-scrollbar wrap relative flex gap-5 overflow-x-auto text-[15px]">
      {children}
    </nav>
  );
}

/** Onglets en bas sur téléphone. */
export function BottomNav() {
  const path = usePath();
  const c = useCounts();
  if (/^\/(p|messages)\/./.test(path)) return null; // la fiche produit et la discussion ont leur propre barre
  const items = [
    { href: "/", label: "Accueil", icon: Home, on: path === "/", n: 0 },
    { href: "/recherche", label: "Catalogue", icon: LayoutGrid, on: path.startsWith("/recherche"), n: 0 },
    { href: "/commandes", label: "Commandes", icon: Package, on: path.startsWith("/commandes"), n: c.orders },
    { href: "/suivis", label: "Suivis", icon: Bell, on: path.startsWith("/suivis"), n: c.unread },
    { href: "/vendeur", label: "Vendre", icon: Store, on: path.startsWith("/vendeur"), n: c.toAnswer },
  ];
  return (
    <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] sm:hidden">
      {items.map(({ href, label, icon: Icon, on, n }) => (
        <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>
          <span className={`relative ${on ? "tab-on" : ""}`}>
            <Icon size={22} strokeWidth={on ? 2.3 : 1.8} className={on ? "text-madd" : ""} />
            <Badge n={n} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
