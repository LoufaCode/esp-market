import Link from "next/link";
import { Contact, Doc } from "@/components/Doc";

export const metadata = { title: "Aide | ESP Market", description: "Commander, récupérer, payer, et quoi faire en cas de problème." };

export default function Help() {
  return (
    <Doc href="/aide" title="Aide">
      <h2>Commander</h2>
      <p>Choisis un produit, indique quand et où tu veux le récupérer, puis envoie la commande. Le vendeur l&apos;accepte et te prévient quand c&apos;est prêt. Tu suis tout dans <Link href="/commandes">Commandes</Link>.</p>
      <h2>Payer</h2>
      <p>Tu paies le vendeur quand tu as le produit en main, en espèces ou comme vous en convenez. Ne paie jamais d&apos;avance à quelqu&apos;un que tu ne connais pas, et ne donne ton code Wave ou Orange Money à personne.</p>
      <h2>Se retrouver</h2>
      <p>Certaines boutiques apportent la commande : choisis « On me l&apos;apporte », l&apos;endroit et l&apos;heure. Les frais s&apos;affichent avant d&apos;envoyer. Reçois-la dans une salle ou devant un bâtiment, pas dans ta chambre.</p>
      <p>Sinon, donnez-vous rendez-vous dans un lieu passant du campus, en journée. Vérifie le produit avant de payer.</p>
      <h2>Annuler</h2>
      <p>Tu peux annuler dans Commandes tant que la commande n&apos;est pas prête. Après, écris au vendeur.</p>
      <h2 id="probleme" className="scroll-mt-32">Le produit a un problème</h2>
      <ul>
        <li>Écris d&apos;abord au vendeur depuis ta commande. La plupart des soucis se règlent là.</li>
        <li>S&apos;il ne répond pas, touche « Signaler un problème » sur sa page. On regarde, et on peut suspendre sa boutique.</li>
        <li>Tu peux aussi nous écrire : <Contact />.</li>
      </ul>
      <p>Tes droits pour rendre un produit sont dans les <Link href="/conditions">conditions d&apos;utilisation</Link>.</p>
      <h2>Dire ce que tu penses du site</h2>
      <p>Une idée, un souci, un bravo : écris dans la <Link href="/avis">boîte à avis</Link>.</p>
      <h2>Vendre</h2>
      <p><Link href="/vendeur">Ouvre ta boutique</Link>, ajoute tes produits, et on la vérifie avant de la montrer au campus. C&apos;est gratuit. Lis d&apos;abord les <Link href="/regles">règles des vendeurs</Link>.</p>
    </Doc>
  );
}
