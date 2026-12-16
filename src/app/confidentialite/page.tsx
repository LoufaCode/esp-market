import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Politique de confidentialité" };

export default function Privacy() {
  return (
    <LegalPage title="Politique de confidentialité" updated="16 décembre 2026">
      <p>
        Cette politique explique quelles données ESP Market traite et pourquoi, au regard de la loi sénégalaise n° 2008-12 du 25 janvier 2008 sur la protection des données
        à caractère personnel. Les formalités éventuelles auprès de la Commission de protection des données personnelles (CDP) sont à confirmer avant l&apos;ouverture publique.
      </p>
      <h2>Données traitées</h2>
      <ul>
        <li>
          <strong>Compte</strong> : adresse e-mail (connexion par code), statut de vérification, éventuelle note de vérification (promo, filière).
        </li>
        <li>
          <strong>Boutique</strong> (si tu vends) : nom de la boutique, prénom, promo, description, numéro WhatsApp, produits et photos. Ces informations sont publiques, car
          elles servent à te contacter.
        </li>
        <li>
          <strong>Utilisation</strong> : boutiques suivies, alertes « me prévenir », notifications, signalements envoyés.
        </li>
        <li>
          <strong>Statistiques anonymes</strong> : vues et clics sur « Contacter », dédupliqués par une empreinte qui change chaque jour. Aucune adresse IP n&apos;est conservée
          en clair.
        </li>
      </ul>
      <h2>Ce que nous ne faisons pas</h2>
      <ul>
        <li>Pas de vente ni de partage de données à des tiers, pas de publicité ciblée.</li>
        <li>Ton adresse e-mail n&apos;est jamais affichée publiquement.</li>
        <li>Les pages privées (espace vendeur, compte, administration) ne sont pas indexées par les moteurs de recherche.</li>
      </ul>
      <h2>Durée de conservation</h2>
      <ul>
        <li>Compte : jusqu&apos;à sa suppression par toi.</li>
        <li>Boutique fermée : supprimée 30 jours après la fermeture.</li>
        <li>Statistiques de vues et de contacts : regroupées par jour, sans identifiant réutilisable.</li>
      </ul>
      <h2>Hébergement</h2>
      <p>Le site est hébergé par Vercel et les données par Supabase. Leur localisation exacte et les garanties de transfert sont à documenter avant l&apos;ouverture publique.</p>
      <h2>Tes droits</h2>
      <p>
        Tu peux consulter et modifier tes informations depuis ton espace, et supprimer ton compte à tout moment (page « Mon compte »). Pour toute autre demande (accès,
        rectification, opposition), écris à l&apos;adresse indiquée dans les mentions légales.
      </p>
    </LegalPage>
  );
}
