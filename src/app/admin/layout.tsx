import Link from "next/link";

export const metadata = { title: { default: "Administration", template: "%s · Administration ESP Market" }, robots: { index: false } };

const TABS = [
  ["/admin", "Vue d'ensemble"],
  ["/admin/signalements", "Signalements"],
  ["/admin/boutiques", "Boutiques"],
  ["/admin/comptes", "Comptes"],
  ["/admin/annonces", "Annonces"],
  ["/admin/demandes", "Demandes"],
  ["/admin/journal", "Journal"],
  ["/admin/parametres", "Paramètres"],
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4">
      <span data-no-catstrip hidden />
      <nav aria-label="Administration" className="no-scrollbar relative -mx-3 mb-4 flex gap-1 overflow-x-auto px-3">
        {TABS.map(([href, label]) => (
          <Link key={href} href={href} className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-white px-3 text-sm font-medium shadow-[var(--shadow-card)] hover:bg-madd-soft">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
