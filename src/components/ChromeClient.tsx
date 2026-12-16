"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Home, LayoutGrid, Store } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";

/** Ombre de l'en-tête après défilement (seul effet de défilement conservé). */
export function HeaderScroll() {
  useEffect(() => {
    const h = document.querySelector(".site-header");
    const on = () => h?.toggleAttribute("data-scrolled", window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return null;
}

/** Bandeau des catégories (masqué en CSS dans l'espace vendeur et l'administration, voir .cat-strip). */
export function CatStrip() {
  const path = usePathname();
  const q = useSearchParams();
  const onSearch = path.startsWith("/recherche");
  return <CatStripLinks cat={onSearch ? q.get("cat") : null} dispo={onSearch && q.get("dispo") === "1"} all={onSearch && !q.get("cat") && q.get("dispo") !== "1"} />;
}

/** Même bandeau, sans catégorie active, affiché pendant le chargement (même hauteur). */
export function CatStripShell() {
  return <CatStripLinks cat={null} dispo={false} all={false} />;
}

function CatStripLinks({ cat, dispo, all }: { cat: string | null; dispo: boolean; all: boolean }) {
  const chip = (on: boolean) =>
    `relative inline-flex min-h-9 shrink-0 items-center rounded-md px-2.5 hover:bg-white/10 hover:text-white ${on ? "font-semibold text-white underline decoration-madd decoration-2 underline-offset-[6px]" : ""}`;
  return (
    <div className="cat-strip bg-navy-2 text-sm text-white/80">
      <nav aria-label="Catégories" className="no-scrollbar relative mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2.5 py-1">
        <Link href="/recherche" className={chip(all)} aria-current={all ? "page" : undefined}>
          Tout
        </Link>
        <Link href="/recherche?dispo=1" className={chip(dispo)} aria-current={dispo ? "page" : undefined}>
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#3ddc84]" aria-hidden="true" />
          Dispo maintenant
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={`/recherche?cat=${c.id}`} className={chip(cat === c.id)} aria-current={cat === c.id ? "page" : undefined}>
            {c.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Onglets en bas sur téléphone (zones tactiles de 44 px au moins). */
export function BottomNavLinks({ unread }: { unread: number }) {
  const path = usePathname();
  if (path.startsWith("/p/")) return null; // la fiche produit a sa propre barre « Contacter »
  const items = [
    { href: "/", label: "Accueil", icon: Home, on: path === "/" },
    { href: "/recherche", label: "Catégories", icon: LayoutGrid, on: path.startsWith("/recherche") },
    { href: "/suivis", label: "Suivis", icon: Heart, on: path.startsWith("/suivis"), badge: unread },
    { href: "/vendeur", label: "Vendre", icon: Store, on: path.startsWith("/vendeur") },
  ];
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
      {items.map(({ href, label, icon: Icon, on, badge }) => (
        <Link
          key={href}
          href={href}
          aria-current={on ? "page" : undefined}
          className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${on ? "text-madd-dark" : "text-ink-soft"}`}
        >
          <Icon size={22} aria-hidden="true" />
          {label}
          {!!badge && (
            <span className="absolute right-[28%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-madd-strong px-1 text-[10px] text-white">
              {badge}
              <span className="sr-only"> non lues</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
