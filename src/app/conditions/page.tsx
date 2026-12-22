import Link from "next/link";
import { HandCoins, Handshake, PackageCheck, Undo2 } from "lucide-react";
import { Cards, Contact, Doc } from "@/components/Doc";

export const metadata = { title: "Conditions d'utilisation | ESP Market" };

export default function Terms() {
  return (
    <Doc
      href="/conditions"
      title="Conditions d'utilisation"
      lead="Tu les acceptes en te connectant. L'essentiel tient en quatre points."
      pose="cherche"
      tone="peach"
      dated
      top={
        <Cards
          items={[
            { icon: <Handshake size={22} />, title: "Entre vous deux", text: "La vente se fait entre le vendeur et l'acheteur. On vous met en contact." },
            { icon: <HandCoins size={22} />, title: "Sans commission", text: "ESP Market n'encaisse rien et ne prend rien sur les ventes." },
            { icon: <PackageCheck size={22} />, title: "Tu paies à la remise", text: "Un paiement fait en avance est à tes risques." },
            { icon: <Undo2 size={22} />, title: "Tu peux changer d'avis", text: "Sept jours ouvrables, sauf pour ce qui se mange ou est fait pour toi." },
          ]}
        />
      }
    >
      <h2>1. Ce qu&apos;est ESP Market</h2>
      <p>Un site qui met en contact des étudiants qui vendent et des étudiants qui achètent. La vente se fait entre le vendeur et l&apos;acheteur. ESP Market ne vend rien, n&apos;encaisse rien et ne prend pas de commission. Certains vendeurs proposent d&apos;apporter la commande : c&apos;est eux qui le font, pas ESP Market, et les frais affichés leur reviennent.</p>
      <p>C&apos;est un projet d&apos;étudiants, indépendant. Ce n&apos;est pas un site officiel de l&apos;École supérieure polytechnique.</p>
      <h2>2. Ton compte</h2>
      <p>Il faut avoir 18 ans, ou l&apos;accord d&apos;un parent. Un compte par personne, avec un vrai prénom et un vrai numéro. Tu es responsable de ce qui est fait avec ton compte.</p>
      <h2>3. Commander</h2>
      <p>Envoyer une commande est une demande. La vente est conclue quand le vendeur l&apos;accepte, au prix affiché à ce moment, en francs CFA. Vous convenez ensemble du lieu et de l&apos;heure. Si le vendeur ne peut plus honorer la commande, il doit te le dire et tu ne dois rien.</p>
      <p>Ne commande pas pour rire : un acheteur qui ne vient pas chercher ses commandes peut être bloqué.</p>
      <h2>4. Payer</h2>
      <p>Le paiement se fait directement au vendeur, quand tu récupères le produit. Un paiement fait en avance est à tes risques : ESP Market ne peut pas le rembourser.</p>
      <h2>5. Rendre un produit</h2>
      <p>La loi sénégalaise te donne sept jours ouvrables après avoir reçu un produit pour changer d&apos;avis, sans raison à donner. Préviens le vendeur par écrit et rends le produit en bon état : il te rembourse au plus tard quinze jours après ton message.</p>
      <p>Ce droit ne s&apos;applique pas :</p>
      <ul>
        <li>à ce qui se mange, se boit ou s&apos;abîme vite ;</li>
        <li>à ce qui est fait pour toi : impression, reliure, couture, gravure ;</li>
        <li>à un cours ou un service déjà commencé avec ton accord.</li>
      </ul>
      <p>Si le produit est abîmé, dangereux ou différent de l&apos;annonce, tu peux toujours demander au vendeur de l&apos;échanger ou de te rembourser.</p>
      <h2>6. Vendre</h2>
      <p>Chaque vendeur suit les <Link href="/regles">règles des vendeurs</Link>. Il est seul responsable de ses produits, de ses prix, de ses photos et de ses obligations légales et fiscales.</p>
      <h2>7. Avis, photos et messages</h2>
      <p>Tu gardes tes droits sur ce que tu publies. Tu nous autorises à l&apos;afficher sur ESP Market et dans les partages du site, tant que tu le laisses en ligne. Un avis porte sur une vraie commande. Pas d&apos;insultes, pas de mensonges, pas d&apos;informations privées sur quelqu&apos;un.</p>
      <h2>8. Ce qu&apos;on peut faire</h2>
      <p>On vérifie les boutiques avant leur ouverture, mais on ne contrôle pas chaque produit. Quand un contenu nous est signalé, on l&apos;examine. On peut masquer un produit, suspendre une boutique ou bloquer un compte qui ne respecte pas ces règles ou la loi. Tu peux contester : <Contact />.</p>
      <p>Il est interdit de contourner la sécurité du site, d&apos;en copier les données en masse ou de se faire passer pour quelqu&apos;un.</p>
      <h2>9. Notre responsabilité</h2>
      <p>On fait de notre mieux pour que le site marche et soit sûr, sans pouvoir garantir qu&apos;il ne s&apos;arrête jamais. La qualité d&apos;un produit, un retard ou un désaccord relèvent du vendeur et de l&apos;acheteur. Rien ici ne retire les droits que la loi te donne.</p>
      <h2>10. Changements, désaccords et loi</h2>
      <p>Si ces conditions changent de façon importante, on le dira sur le site. En cas de désaccord, <Contact /> d&apos;abord. La loi applicable est celle du Sénégal, et à défaut d&apos;accord, les tribunaux sénégalais sont compétents.</p>
    </Doc>
  );
}
