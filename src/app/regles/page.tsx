import Link from "next/link";
import { Contact, Doc } from "@/components/Doc";

export const metadata = { title: "Règles des vendeurs | ESP Market", description: "Ce qu'on peut vendre sur ESP Market, et ce qu'on s'engage à faire." };

export default function Rules() {
  return (
    <Doc href="/regles" title="Règles des vendeurs" lead="Tu les acceptes en ouvrant ta boutique." dated>
      <h2>Tu t&apos;engages à</h2>
      <ul>
        <li>montrer le vrai produit, au vrai prix, tous frais compris ;</li>
        <li>fermer ta boutique ou arrêter un produit quand tu n&apos;en as plus ;</li>
        <li>répondre aux commandes, et prévenir si tu ne peux pas les honorer ;</li>
        <li>respecter les clients, et n&apos;utiliser leur numéro que pour leur commande ;</li>
        <li>respecter la loi, les impôts et le règlement de ton école pour ce que tu vends.</li>
      </ul>
      <h2>Si tu vends à manger ou à boire</h2>
      <ul>
        <li>Prépare et garde tes produits proprement, au frais si nécessaire.</li>
        <li>Vends-les le jour même s&apos;ils ne se conservent pas.</li>
        <li>Écris les ingrédients qui provoquent des allergies : arachide, lait, œuf, poisson, gluten.</li>
      </ul>
      <p>Tu es responsable si quelqu&apos;un tombe malade à cause de ton produit.</p>
      <h2>Interdit</h2>
      <ul>
        <li>alcool, tabac, cigarettes électroniques, drogues ;</li>
        <li>médicaments, compléments et produits éclaircissants ;</li>
        <li>armes, couteaux, produits dangereux ;</li>
        <li>contrefaçons, objets volés, comptes et abonnements partagés ;</li>
        <li>sujets d&apos;examen, devoirs ou mémoires faits à la place d&apos;un étudiant, livres copiés sans autorisation ;</li>
        <li>contenu sexuel, haineux ou humiliant ;</li>
        <li>prêts d&apos;argent, paris, investissements, ventes pyramidales ;</li>
        <li>photos, numéros ou informations sur d&apos;autres personnes.</li>
      </ul>
      <h2>Photos et logo</h2>
      <p>Utilise tes propres images. N&apos;emploie pas le logo d&apos;une marque ou de l&apos;école sans leur accord, et ne montre pas une personne qui ne l&apos;a pas accepté.</p>
      <h2>Si une règle n&apos;est pas respectée</h2>
      <p>On peut masquer un produit ou suspendre une boutique, et tu vois la raison. Pour une arnaque ou un produit dangereux, c&apos;est immédiat. Si tu n&apos;es pas d&apos;accord, écris-nous : <Contact />.</p>
      <p>Le reste est dans les <Link href="/conditions">conditions d&apos;utilisation</Link>.</p>
    </Doc>
  );
}
