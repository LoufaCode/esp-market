import Link from "next/link";
import { Banknote, Check, Copy, EyeOff, FileX2, MessageSquareX, Pill, ShieldX, Wine } from "lucide-react";
import { Contact, Doc } from "@/components/Doc";

export const metadata = { title: "Règles des vendeurs | ESP Market", description: "Ce qu'on peut vendre sur ESP Market, et ce qu'on s'engage à faire." };

const YES = [
  "Montrer le vrai produit, au vrai prix, tous frais compris.",
  "Fermer ta boutique ou arrêter un produit quand tu n'en as plus.",
  "Répondre aux commandes, et prévenir si tu ne peux pas les honorer.",
  "Reprendre et rembourser un produit abîmé, dangereux ou différent de ton annonce.",
  "Respecter les clients, et n'utiliser leur numéro que pour leur commande.",
  "Respecter la loi, les impôts et le règlement de ton école pour ce que tu vends.",
];
const NO = [
  { icon: Wine, t: "Alcool, tabac, cigarettes électroniques, drogues" },
  { icon: Pill, t: "Médicaments, compléments, produits éclaircissants" },
  { icon: ShieldX, t: "Armes, couteaux, produits dangereux" },
  { icon: Copy, t: "Contrefaçons, objets volés, comptes et abonnements partagés" },
  { icon: FileX2, t: "Sujets d'examen, devoirs ou mémoires faits à la place d'un étudiant, livres copiés sans autorisation" },
  { icon: MessageSquareX, t: "Contenu sexuel, haineux ou humiliant" },
  { icon: Banknote, t: "Prêts d'argent, paris, investissements, ventes pyramidales" },
  { icon: EyeOff, t: "Photos, numéros ou informations sur d'autres personnes" },
];

export default function Rules() {
  return (
    <Doc
      href="/regles"
      title="Règles des vendeurs"
      lead="Simples, et les mêmes pour tous. Tu les acceptes en ouvrant ta boutique."
      pose="sac"
      tone="peach"
      dated
      top={
        <>
          <section className="mt-10 grid gap-4 lg:grid-cols-2">
            <div className="rounded-[18px] bg-page p-6 sm:p-9">
              <h2 className="display text-3xl sm:text-4xl">Tu t&apos;engages à</h2>
              <ul className="mt-5 space-y-3.5">
                {YES.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ok text-white"><Check size={15} strokeWidth={3} /></span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-[18px] tone-yellow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/aide/cuisine.webp" alt="Un plateau de fatayas" width={1000} height={420} loading="lazy" className="h-44 w-full object-cover sm:h-52" />
              <div className="p-6 sm:p-9">
                <h2 className="display text-3xl sm:text-4xl">Tu vends à manger ?</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5">
                  <li>Prépare et garde tes produits proprement, au frais si nécessaire.</li>
                  <li>Vends-les le jour même s&apos;ils ne se conservent pas.</li>
                  <li>Écris ce qui provoque des allergies : arachide, lait, œuf, poisson, gluten.</li>
                </ul>
                <p className="mt-4 font-semibold">Tu es responsable si quelqu&apos;un tombe malade à cause de ton produit.</p>
              </div>
            </div>
          </section>
          <section className="mt-12">
            <h2 className="display text-3xl sm:text-4xl">Interdit</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {NO.map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-4 rounded-[18px] border border-line p-4 sm:block sm:p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-bad/10 text-bad sm:mb-3"><Icon size={21} /></span>
                  <span className="font-medium leading-snug">{t}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      }
    >
      <h2>Photos et logo</h2>
      <p>Utilise tes propres images. N&apos;emploie pas le logo d&apos;une marque ou de l&apos;école sans leur accord, et ne montre pas une personne qui ne l&apos;a pas accepté.</p>
      <p>On peut montrer tes produits et le nom de ta boutique dans nos affiches et nos vidéos, gratuitement. Si tu ne veux pas, dis-le-nous.</p>
      <h2>Prix et promotions</h2>
      <p>L&apos;ancien prix d&apos;une promotion doit être un vrai prix, que tu as vraiment demandé avant. Pas de frais surprise au moment de la remise.</p>
      <h2>Quand un client rend un produit</h2>
      <p>Il a sept jours ouvrables pour changer d&apos;avis, et il rend le produit en bon état. Tu le rembourses au plus tard quinze jours après son message.</p>
      <p>Tu peux refuser le retour de ce qui se mange ou s&apos;abîme vite, de ce que tu as fabriqué spécialement pour lui, d&apos;un parfum, d&apos;une crème, d&apos;un maquillage, d&apos;un soin ou d&apos;un sous-vêtement déjà ouvert ou essayé, et d&apos;un produit que le client a abîmé ou bien entamé. Pour les parfums et les crèmes, dis-lui avant de vendre : « Une fois ouvert, je ne reprends pas. »</p>
      <p>Mais si le produit était abîmé, dangereux, faux ou différent de ton annonce, tu l&apos;échanges ou tu le rembourses, même ouvert.</p>
      <p>Pour te protéger : montre le produit au client avant qu&apos;il paie, prends une photo à ce moment-là, et garde vos messages. En cas de désaccord, envoie-nous tout ça.</p>
      <h2>Si une règle n&apos;est pas respectée</h2>
      <p>On peut masquer un produit ou suspendre une boutique, et tu vois la raison. Pour une arnaque ou un produit dangereux, c&apos;est immédiat. Si tu n&apos;es pas d&apos;accord, <Contact />.</p>
      <p>Le reste est dans les <Link href="/conditions">conditions d&apos;utilisation</Link>.</p>
    </Doc>
  );
}
