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
            { icon: <Undo2 size={22} />, title: "Tu peux changer d'avis", text: "Sept jours ouvrables, sauf nourriture, sur mesure, parfum ou crème ouverts." },
          ]}
        />
      }
    >
      <h2>1. Ce qu&apos;est ESP Market</h2>
      <p>Un site qui met en contact des étudiants qui vendent et des étudiants qui achètent. La vente se fait entre le vendeur et l&apos;acheteur. ESP Market n&apos;est ni le vendeur ni l&apos;acheteur : le site héberge les annonces, n&apos;encaisse rien et ne prend pas de commission. Certains vendeurs proposent d&apos;apporter la commande : c&apos;est eux qui le font, pas ESP Market, et les frais affichés leur reviennent.</p>
      <p>C&apos;est un projet d&apos;étudiants, indépendant. Ce n&apos;est pas un site officiel de l&apos;École supérieure polytechnique.</p>
      <h2>2. Ton compte</h2>
      <p>Il faut avoir 18 ans, ou l&apos;accord d&apos;un parent. Un compte par personne, avec un vrai prénom et un vrai numéro. Tu es responsable de ce qui est fait avec ton compte : garde ton compte Google pour toi, et préviens-nous si quelqu&apos;un d&apos;autre l&apos;utilise.</p>
      <h2>3. Commander</h2>
      <p>Le site est en français, et commander se fait en trois étapes :</p>
      <ul>
        <li>tu choisis le produit, l&apos;option et la quantité ;</li>
        <li>tu vérifies le détail, le total et les frais, et tu corriges si besoin ;</li>
        <li>tu envoies la commande. Elle reste visible dans « Commandes » avec sa date, son numéro et son prix.</li>
      </ul>
      <p>Envoyer une commande est une demande. La vente est conclue quand le vendeur l&apos;accepte, au prix affiché à ce moment, en francs CFA. Vous convenez ensemble du lieu et de l&apos;heure. Si le vendeur ne peut plus honorer la commande, il doit te le dire et tu ne dois rien.</p>
      <p>Ne commande pas pour rire : un acheteur qui ne vient pas chercher ses commandes peut être bloqué.</p>
      <h2>4. Payer</h2>
      <p>Le paiement se fait directement au vendeur, quand tu récupères le produit. Regarde-le bien avant de payer : s&apos;il ne correspond pas à l&apos;annonce, tu peux refuser. Un paiement fait en avance est à tes risques : ESP Market ne peut pas le rembourser. Wave, Orange Money et les autres moyens de paiement suivent leurs propres règles.</p>
      <h2>5. Rendre un produit</h2>
      <p>La loi sénégalaise te donne sept jours ouvrables après avoir reçu un produit pour changer d&apos;avis, sans raison à donner. Préviens le vendeur par écrit et rends le produit en bon état et complet : il te rembourse au plus tard quinze jours après ton message. Les frais pour le rapporter sont pour toi, sauf si le produit n&apos;est pas le bon.</p>
      <p>Tu ne peux pas changer d&apos;avis pour :</p>
      <ul>
        <li>ce qui se mange, se boit ou s&apos;abîme vite ;</li>
        <li>ce qui est fabriqué spécialement pour toi : couture à tes mesures, prénom gravé ;</li>
        <li>un parfum, une crème, du maquillage, un soin ou un sous-vêtement déjà ouvert ou essayé, par hygiène. Encore fermé, il se rend ;</li>
        <li>un produit que tu as abîmé, bien entamé ou dont il manque une partie ;</li>
        <li>un cours ou un service déjà commencé avec ton accord.</li>
      </ul>
      <p>Par contre, si le produit était déjà abîmé, dangereux, faux ou différent de l&apos;annonce, tu peux toujours demander au vendeur de l&apos;échanger ou de te rembourser, même ouvert. Préviens-le dès que tu le vois, avec des photos.</p>
      <p>Vous n&apos;êtes pas d&apos;accord ? Envoyez-nous les photos et vos messages. On écoute les deux et on donne notre avis, mais on ne rembourse pas à la place du vendeur. Mentir sur un défaut, ou rendre un autre produit que celui acheté, peut faire bloquer ton compte.</p>
      <h2>6. Vendre</h2>
      <p>Chaque vendeur suit les <Link href="/regles">règles des vendeurs</Link>. Il est seul responsable de ses produits, de ses prix, de ses photos et de ses obligations légales et fiscales.</p>
      <p>Si quelqu&apos;un nous réclame quelque chose à cause d&apos;un produit, d&apos;une photo ou d&apos;un texte d&apos;une boutique, c&apos;est à son vendeur d&apos;en répondre, et de prendre en charge ce que ça nous coûte.</p>
      <h2>7. Avis, photos et messages</h2>
      <p>Tu gardes tes droits sur ce que tu publies. Tu nous autorises à l&apos;afficher sur ESP Market et dans les partages du site, tant que tu le laisses en ligne.</p>
      <p>Si tu vends, on peut aussi montrer tes produits, tes photos et le nom de ta boutique dans nos affiches, nos vidéos et sur nos réseaux, gratuitement, pour faire connaître le site. Tu ne veux pas ? Dis-le-nous et on arrête. Ce qui est déjà imprimé ou partagé par d&apos;autres ne peut pas toujours être rattrapé.</p>
      <p>Un avis porte sur une vraie commande. Pas d&apos;insultes, pas de mensonges, pas d&apos;informations privées sur quelqu&apos;un.</p>
      <h2>8. Ce qu&apos;on peut faire</h2>
      <p>On vérifie les boutiques avant leur ouverture, mais on ne contrôle pas chaque produit. Quand un contenu nous est signalé, on l&apos;examine. On peut masquer un produit, suspendre une boutique ou bloquer un compte qui ne respecte pas ces règles ou la loi. Tu peux contester : <Contact />.</p>
      <p>Il est interdit :</p>
      <ul>
        <li>de tromper, d&apos;arnaquer ou de se faire passer pour quelqu&apos;un d&apos;autre, ou pour l&apos;équipe du site ;</li>
        <li>de publier de faux avis, de fausses commandes ou de faux signalements ;</li>
        <li>de contourner la sécurité du site, de l&apos;attaquer ou de l&apos;encombrer ;</li>
        <li>de copier ses données en masse, ou d&apos;utiliser les numéros pour autre chose qu&apos;une commande.</li>
      </ul>
      <p>Si la justice nous le demande, on lui transmet les informations que la loi nous oblige à garder sur un compte.</p>
      <h2>9. Signaler un contenu, et répondre</h2>
      <p>Touche « Signaler un problème » sur le produit ou la boutique, ou <Contact />. Dis-nous où est le contenu et pourquoi il pose problème. S&apos;il est clairement illégal, on le retire rapidement.</p>
      <p>Si tu es cité sur le site, tu as trois mois après la publication pour demander qu&apos;on affiche ta réponse.</p>
      <h2>10. Notre responsabilité</h2>
      <p>On fait de notre mieux pour que le site marche et soit sûr, sans pouvoir garantir qu&apos;il ne s&apos;arrête jamais. La qualité d&apos;un produit, un retard, un paiement ou un désaccord relèvent du vendeur et de l&apos;acheteur. On n&apos;est pas responsables non plus d&apos;une panne qui ne dépend pas de nous : réseau, électricité, Google, WhatsApp ou nos hébergeurs.</p>
      <p>ESP Market est un projet étudiant gratuit. S&apos;il doit s&apos;arrêter, on prévient sur le site avant de le fermer, sauf urgence.</p>
      <p>Rien ici ne retire les droits que la loi te donne.</p>
      <h2>11. Changements, désaccords et loi</h2>
      <p>Une commande suit les conditions en ligne le jour où elle est envoyée. Si elles changent de façon importante, on le dira sur le site. Si une phrase n&apos;est pas valable, le reste s&apos;applique toujours. En cas de désaccord, <Contact /> d&apos;abord. La loi applicable est celle du Sénégal, et à défaut d&apos;accord, les tribunaux sénégalais sont compétents.</p>
    </Doc>
  );
}
