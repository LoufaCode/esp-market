import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Conditions d'utilisation" };

export default function Terms() {
  return (
    <LegalPage title="Conditions d'utilisation" updated="16 décembre 2026">
      <h2>1. Ce qu&apos;est ESP Market</h2>
      <p>
        ESP Market est une vitrine qui permet aux étudiants de présenter ce qu&apos;ils vendent et aux acheteurs de les contacter sur WhatsApp. ESP Market n&apos;est pas
        vendeur, ne prend aucune commission, n&apos;encaisse aucun paiement et n&apos;intervient pas dans les échanges. Les ventes se concluent directement entre étudiants,
        avec paiement en main propre.
      </p>
      <h2>2. Compte</h2>
      <ul>
        <li>La consultation des offres est libre et ne demande pas de compte.</li>
        <li>Vendre, suivre une boutique, être prévenu ou signaler demande une connexion par code envoyé par e-mail.</li>
        <li>Une boutique devient visible après vérification de l&apos;appartenance à l&apos;École (adresse e-mail de l&apos;École ou validation par l&apos;équipe).</li>
        <li>Tu es responsable de l&apos;exactitude des informations que tu publies (prix, disponibilité, photos, numéro WhatsApp).</li>
      </ul>
      <h2>3. Ce qui est interdit</h2>
      <ul>
        <li>Produits illégaux, dangereux, contrefaits, médicaments, alcool, tabac, armes, contenus pour adultes.</li>
        <li>Fausses promotions, prix trompeurs, photos qui ne correspondent pas au produit.</li>
        <li>Usurper l&apos;identité d&apos;une autre personne, harceler ou insulter.</li>
        <li>Publier les coordonnées d&apos;une autre personne sans son accord.</li>
      </ul>
      <h2>4. Modération</h2>
      <p>
        Toute personne connectée peut signaler une annonce ou une boutique. L&apos;équipe peut masquer une annonce, suspendre une boutique ou un compte. Le motif est indiqué
        à la personne concernée, qui peut contester en écrivant à l&apos;adresse indiquée dans les mentions légales. Chaque décision est journalisée.
      </p>
      <h2 id="securite">5. Conseils de sécurité</h2>
      <ul>
        <li>Retrouvez-vous dans un lieu fréquenté du campus, en journée.</li>
        <li>Vérifie le produit avant de payer. Ne paie jamais à l&apos;avance.</li>
        <li>Ne partage pas d&apos;informations personnelles inutiles.</li>
        <li>En cas de problème, signale l&apos;annonce et préviens l&apos;administration de l&apos;École si nécessaire.</li>
      </ul>
      <h2>6. Litiges</h2>
      <p>
        Un litige sur une vente se règle entre l&apos;acheteur et le vendeur. ESP Market peut, sur signalement, retirer une annonce ou suspendre une boutique, mais ne
        rembourse pas et ne garantit pas les produits.
      </p>
      <h2>7. Fermeture et suppression</h2>
      <p>Tu peux fermer ta boutique ou supprimer ton compte à tout moment depuis ton espace. Une boutique fermée est supprimée définitivement après 30 jours.</p>
    </LegalPage>
  );
}
