import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Mentions légales" };

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function Legal() {
  return (
    <LegalPage title="Mentions légales" updated="16 décembre 2026">
      <h2>Éditeur</h2>
      <p>
        ESP Market est un projet étudiant créé dans le cadre du hackathon PolyHack de l&apos;École Supérieure Polytechnique de Dakar. Il n&apos;est pas, à ce jour, un
        service officiel de l&apos;École. L&apos;utilisation du nom « ESP » est soumise à l&apos;accord de l&apos;École.
      </p>
      <h2>Contact</h2>
      <p>{CONTACT ? <a href={`mailto:${CONTACT}`} className="underline">{CONTACT}</a> : "Adresse de contact à renseigner (variable NEXT_PUBLIC_CONTACT_EMAIL)."}</p>
      <h2>Hébergement</h2>
      <p>Site : Vercel Inc. Données : Supabase Inc.</p>
      <h2>Contenus</h2>
      <p>
        Les annonces sont publiées sous la responsabilité de leurs auteurs. Les photos de démonstration proviennent de Pexels et Wikimedia Commons (voir la page Crédits photos).
        La mascotte Jaay et le logo appartiennent à l&apos;équipe du projet.
      </p>
    </LegalPage>
  );
}
