import Link from "next/link";
import { EDITOR, UPDATED } from "@/lib/legal";
import { Jaay, type JaayPose } from "./Jaay";

const PAGES = [
  ["/aide", "Comment ça marche"],
  ["/regles", "Règles des vendeurs"],
  ["/conditions", "Conditions d'utilisation"],
  ["/confidentialite", "Tes données"],
  ["/mentions-legales", "Mentions légales"],
  ["/credits", "Crédits photos"],
] as const;

const TONES = { yellow: "bg-[#ffc21a] text-navy", peach: "bg-[#ffe3cf] text-navy", navy: "bg-navy text-white", orange: "bg-madd text-navy" };

type Props = { href: string; title: string; lead: string; pose: JaayPose; tone: keyof typeof TONES; dated?: boolean; top?: React.ReactNode; children?: React.ReactNode };

/** Page d'aide ou de règles : une bannière avec Jaay, l'essentiel en images (top), puis le texte complet. */
export function Doc({ href, title, lead, pose, tone, dated, top, children }: Props) {
  return (
    <div className="wrap pt-5">
      <header className={`relative flex min-h-48 items-center overflow-hidden rounded-[18px] sm:min-h-64 ${TONES[tone]}`}>
        <div className="w-[64%] py-7 pl-5 sm:pl-12">
          <h1 className="display text-[2rem] sm:text-6xl">{title}</h1>
          <p className="mt-2.5 max-w-md sm:text-xl">{lead}</p>
        </div>
        {/* Jaay est derrière le bord : seul le haut dépasse. */}
        <span className={`absolute right-0 top-4 sm:right-16 sm:top-6 ${pose === "dodo" ? "w-40 sm:w-80" : "w-32 sm:w-56"}`}>
          <Jaay pose={pose} first className="w-full" />
        </span>
      </header>
      <nav aria-label="Aide et règles" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 text-sm">
        {PAGES.map(([to, label]) => (
          <Link key={to} href={to} aria-current={to === href ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-2 font-medium ${to === href ? "order-first bg-navy text-white sm:order-none" : "bg-page hover:bg-line"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {top}
      {children && (
        <article className="mt-12 max-w-2xl leading-relaxed [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-9 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-1.5 [&_p]:mt-2.5 [&_ul]:mt-2.5 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
          {dated && <p className="!mt-10 text-sm text-ink-soft">Mis à jour le {UPDATED}.</p>}
        </article>
      )}
    </div>
  );
}

/** Trois ou quatre idées à retenir, avec un dessin chacune. */
export function Cards({ title, items }: { title?: string; items: { icon: React.ReactNode; title: string; text: string }[] }) {
  return (
    <section className="mt-10">
      {title && <h2 className="display mb-5 text-3xl sm:text-4xl">{title}</h2>}
      <ul className={`grid gap-3 sm:grid-cols-2 sm:gap-4 ${items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
        {items.map((x) => (
          <li key={x.title} className="flex gap-4 rounded-[18px] bg-page p-5 sm:block sm:p-6">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-navy text-white sm:mb-4">{x.icon}</span>
            <span>
              <span className="block text-lg font-bold leading-tight">{x.title}</span>
              <span className="mt-1 block text-ink-soft">{x.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Écrire à l'équipe : par e-mail si une adresse est réglée, sinon sur la page « Nous écrire ». */
export function Contact({ children = "écris-nous", className }: { children?: React.ReactNode; className?: string }) {
  return EDITOR.email ? (
    <a href={`mailto:${EDITOR.email}`} className={className}>
      {children}
    </a>
  ) : (
    <Link href="/avis" className={className}>
      {children}
    </Link>
  );
}
