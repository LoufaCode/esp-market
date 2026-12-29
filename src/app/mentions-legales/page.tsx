import Link from "next/link";
import { Contact, Doc } from "@/components/Doc";
import { EDITOR } from "@/lib/legal";

export const metadata = { title: "Mentions légales | ESP Market" };

export default function Legal() {
  return (
    <Doc href="/mentions-legales" title="Mentions légales" lead="Qui est derrière le site, et comment nous joindre." pose="cafe" tone="yellow" dated>
      <h2>Qui publie ce site</h2>
      {EDITOR.name ? <p>{EDITOR.name}, étudiant à Dakar, Sénégal, responsable de la publication.</p> : <p>Un groupe d&apos;étudiants, à Dakar, Sénégal.</p>}
      {EDITOR.email ? (
        <p>
          Réclamations et signalements : <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>
          {EDITOR.phone && <>, {EDITOR.phone}</>}
        </p>
      ) : (
        <p>Une réclamation ou un signalement ? <Contact>Écris-nous sur cette page</Contact>, on te répond sur le site.</p>
      )}
      <p>ESP Market est un projet d&apos;étudiants, indépendant. Ce n&apos;est pas un site officiel de l&apos;École supérieure polytechnique ni de l&apos;UCAD.</p>
      <h2>Qui l&apos;héberge</h2>
      <p>Le site : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis (vercel.com). Les données et les photos : Supabase Pte. Ltd., Singapour (supabase.com), sur des serveurs en Irlande.</p>
      <h2>Nom, logo et mascotte</h2>
      <p>Le nom ESP Market, le sac qui sourit et Jaay ne peuvent pas être repris sans notre accord. Les photos des produits et les logos des boutiques appartiennent à leurs vendeurs. Les autres photos sont créditées <Link href="/credits">sur cette page</Link>.</p>
      <h2>Signaler un contenu</h2>
      <p>Chaque produit et chaque boutique a un lien « Signaler un problème ». Si une photo ou un texte te concerne et te porte tort, <Contact /> : on le retire s&apos;il n&apos;a rien à faire là. Si tu es cité sur le site, tu peux aussi demander qu&apos;on affiche ta réponse, dans les trois mois après la publication.</p>
    </Doc>
  );
}
