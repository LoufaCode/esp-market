import { BadgeX, EyeOff, Trash2 } from "lucide-react";
import { MeasureChoice } from "@/components/Consent";
import { Cards, Contact, Doc } from "@/components/Doc";

export const metadata = { title: "Tes données | ESP Market", description: "Ce qu'ESP Market garde sur toi, pourquoi, qui le voit et comment l'effacer." };

export default function Privacy() {
  return (
    <Doc
      href="/confidentialite"
      title="Tes données"
      lead="Ce qu'on garde, pourquoi, et qui le voit."
      pose="dodo"
      tone="navy"
      dated
      top={
        <Cards
          items={[
            { icon: <BadgeX size={22} />, title: "Rien à vendre", text: "Pas de publicité, et tes données ne sont jamais revendues." },
            { icon: <EyeOff size={22} />, title: "Ton numéro n'est pas affiché", text: "Si tu achètes, seuls le vendeur de ta commande et l'équipe du site le voient. Si tu vends, une personne connectée peut l'obtenir pour te contacter, et l'équipe du site le voit." },
            { icon: <Trash2 size={22} />, title: "Tu peux partir", text: "Dans « Compte », tu supprimes ton compte toi-même, quand tu veux." },
          ]}
        />
      }
    >
      <h2>Ce qu&apos;on garde, et pourquoi</h2>
      <ul>
        <li>Ton nom, ton e-mail et l&apos;adresse de ta photo Google : pour te reconnaître quand tu reviens, et t&apos;envoyer un mail de bienvenue ou des nouvelles de tes commandes et de ta boutique. Jamais de publicité. On n&apos;a jamais ton mot de passe.</li>
        <li>Ton prénom et ton numéro WhatsApp : pour tes commandes. Tu les changes quand tu veux dans « Compte ».</li>
        <li>Ta photo de profil, si tu en mets une : elle s&apos;affiche seulement chez le vendeur à qui tu commandes ou écris, et chez l&apos;administrateur si une discussion est signalée.</li>
        <li>Tes commandes, tes avis, tes suivis, tes j&apos;aime, tes signalements et tes messages dans la boîte à avis : pour faire marcher le site.</li>
        <li>Tes messages avec une boutique ou un client : pour que vous puissiez vous parler. Vous êtes les deux seuls à les lire sur le site. Si l&apos;un de vous signale la discussion, l&apos;administrateur peut la lire pour régler le problème.</li>
        <li>Si tu actives les notifications : l&apos;adresse technique de ton appareil, pour te prévenir. Tu peux les couper dans « Compte ».</li>
        <li>Si une photo refuse de partir : le modèle de ton navigateur, le type et la taille du fichier, sans ton nom ni la photo. Ça sert à réparer.</li>
        <li>Si tu nous écris sur WhatsApp ou par mail : ton message et ton contact, le temps de te répondre.</li>
        <li>Si tu vends : ta boutique, tes produits, tes images, ta classe, ton nom complet, et la date où tu as accepté les règles.</li>
      </ul>
      <p>Ne mets rien de sensible (santé, religion, pièce d&apos;identité) dans une commande ou un message.</p>
      <h2>Qui voit ton numéro</h2>
      <p>Si tu achètes : le vendeur à qui tu commandes. Si tu vends : une personne connectée peut l&apos;obtenir pour te contacter. Il n&apos;est jamais affiché dans le catalogue. Les administrateurs du site voient aussi le nom, l&apos;e-mail, le numéro et le nombre de commandes de chaque compte, et le nom complet des vendeurs. Ça sert à vérifier les comptes, à vous joindre en cas de problème et à bloquer les abus. Personne d&apos;autre n&apos;a accès à ces informations.</p>
      <h2>Où sont tes données</h2>
      <p>Chez Supabase, en Irlande. Le site est hébergé par Vercel, aux États-Unis, et la connexion passe par Google. Si tu choisis WhatsApp, ces messages-là suivent ses propres règles. Les notifications passent par le service de ton navigateur (Google, Apple, Mozilla ou Microsoft). Les mails partent d&apos;un compte Gmail, donc par Google. Si un vendeur choisit de recevoir ses commandes sur WhatsApp, son prénom, son numéro, les produits, le total et le numéro de la commande passent par Meta, jamais le nom ni le numéro du client.</p>
      <h2>Compter les visites</h2>
      <p>On compte combien de personnes viennent chaque jour. Ton navigateur tire un numéro au hasard, sans lien avec ton nom, et il change tous les jours : on ne peut pas te suivre d&apos;un jour à l&apos;autre. Tu peux refuser ici, le site marche pareil.</p>
      <MeasureChoice />
      <p>Ton navigateur garde aussi ta connexion et les derniers produits que tu as regardés. Ces produits restent sur ton appareil.</p>
      <h2>Combien de temps</h2>
      <p>Les photos envoyées dans les messages sont effacées après 30 jours, les messages après six mois. Le reste, tant que tu as un compte. Dans « Compte », tu peux le supprimer toi-même : ton profil, ta boutique et tes images sont effacés. Tes commandes passées restent chez le vendeur, sans ton nom ni ton numéro.</p>
      <h2>Tes droits</h2>
      <p>La loi sénégalaise sur les données personnelles (loi 2008-12) te permet de voir tes données, de les corriger, de les faire effacer ou de t&apos;opposer à leur usage. Pour ça, <Contact />. Si la réponse ne te convient pas, tu peux saisir la <a href="https://www.cdp.sn" target="_blank" rel="noreferrer">Commission de protection des données personnelles</a>.</p>
    </Doc>
  );
}
