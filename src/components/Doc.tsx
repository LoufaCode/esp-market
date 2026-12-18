import Link from "next/link";
import { EDITOR, UPDATED } from "@/lib/legal";

const PAGES = [
  ["/aide", "Aide"],
  ["/conditions", "Conditions d'utilisation"],
  ["/regles", "Règles des vendeurs"],
  ["/confidentialite", "Tes données"],
  ["/mentions-legales", "Mentions légales"],
] as const;

/** Page de texte : les autres pages à gauche, une colonne facile à lire. */
export function Doc({ href, title, lead, dated, children }: { href: string; title: string; lead?: string; dated?: boolean; children: React.ReactNode }) {
  return (
    <div className="wrap grid gap-8 pt-6 lg:grid-cols-[220px_1fr] lg:gap-14 lg:pt-10">
      <nav aria-label="Aide et règles" className="no-scrollbar flex gap-5 overflow-x-auto border-b border-line text-sm lg:flex-col lg:gap-0 lg:border-0">
        {PAGES.map(([to, label]) => (
          <Link
            key={to}
            href={to}
            aria-current={to === href ? "page" : undefined}
            className={`shrink-0 border-b-2 pb-2 lg:border-b-0 lg:border-l-2 lg:px-4 lg:py-2 ${to === href ? "border-madd font-semibold" : "border-transparent text-ink-soft hover:text-ink lg:border-line"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <article className="max-w-2xl leading-relaxed [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-9 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-1.5 [&_p]:mt-2.5 [&_ul]:mt-2.5 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {lead && <p className="text-lg text-ink-soft">{lead}</p>}
        {children}
        {dated && <p className="!mt-10 text-sm text-ink-soft">Mis à jour le {UPDATED}.</p>}
      </article>
    </div>
  );
}

/** Le contact du site, ou une phrase neutre tant qu'il n'est pas réglé. */
export function Contact() {
  return EDITOR.email ? <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a> : <>l&apos;adresse indiquée dans les mentions légales</>;
}
