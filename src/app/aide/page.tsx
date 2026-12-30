import Link from "next/link";
import { Ban, MapPin, MessageCircle, ShieldAlert, Undo2, Wallet } from "lucide-react";
import { Cards, Contact, Doc } from "@/components/Doc";
import { Film } from "@/components/Film";

export const metadata = { title: "Comment ça marche | ESP Market", description: "Commander, récupérer, payer, et quoi faire en cas de problème." };

const STEPS = [
  { img: "choisir", title: "Choisis", text: "Le prix, les photos et les avis sont là. Une question ? Écris au vendeur.", alt: "La page d'un produit, avec son prix et le bouton Commander" },
  { img: "commander", title: "Dis où et quand", text: "Tu passes la prendre, ou on te l'apporte si la boutique le fait.", alt: "La commande : le lieu et l'heure à remplir" },
  { img: "suivre", title: "Suis ta commande", text: "Le vendeur l'accepte, puis te prévient quand c'est prêt.", alt: "Une commande prête, dans Mes commandes" },
];

const FAQ = [
  { q: "Je peux annuler ?", a: <>Oui, dans <Link href="/commandes">Mes commandes</Link>, tant que la commande n&apos;est pas prête. Après, écris au vendeur.</> },
  { q: "Combien coûte la livraison ?", a: <>Chaque boutique décide. Les frais s&apos;affichent avant que tu envoies la commande. Fais-toi livrer dans une salle ou devant un bâtiment, pas dans ta chambre.</> },
  { q: "Je peux rendre un produit ?", a: <>Souvent oui, dans les sept jours ouvrables. Mais pas ce qui se mange, ce qui est fait pour toi, ni un parfum ou une crème déjà ouverts. Le détail est dans les <Link href="/conditions">conditions d&apos;utilisation</Link>.</> },
  { q: "Qui voit mon numéro ?", a: <>Le vendeur chez qui tu commandes, et l&apos;équipe du site. Si tu vends, une personne connectée peut l&apos;obtenir pour te contacter. Tout est expliqué dans <Link href="/confidentialite">Tes données</Link>.</> },
  { q: "Et si je veux vendre ?", a: <><Link href="/vendeur">Ouvre ta boutique</Link>, ajoute tes produits, et on la vérifie avant de la montrer à toute l&apos;ESP. C&apos;est gratuit. Lis d&apos;abord les <Link href="/regles">règles des vendeurs</Link>.</> },
  { q: "J'ai une idée pour le site", a: <>On veut l&apos;entendre : <Contact />.</> },
];

export default function Help() {
  return (
    <Doc
      href="/aide"
      title="Comment ça marche"
      lead="Quatre étapes, et c'est dans ta main."
      pose="telephone"
      tone="yellow"
      top={
        <>
          <ol className="rise-row mt-8 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.img}>
                <div className="flex h-80 justify-center overflow-hidden rounded-[18px] bg-page px-6 pt-7">
                  <div className="phone !max-w-[230px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/aide/${s.img}.webp`} alt={s.alt} width={600} height={821} className="w-full" />
                  </div>
                </div>
                <Step n={i + 1} title={s.title} text={s.text} />
              </li>
            ))}
            <li>
              <div className="flex h-80 items-end justify-end overflow-hidden rounded-[18px] tone-peach">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/marque/remise.webp" alt="Jaay remet un sac ESP Market à un étudiant" width={1160} height={905} className="w-full" />
              </div>
              <Step n={4} title="Paie quand tu l'as" text="Vous vous retrouvez à l'ESP. Tu regardes, puis tu paies." />
            </li>
          </ol>

          <Film title="Tu préfères regarder ?" />

          <Cards
            title="Pour que ça se passe bien"
            items={[
              { icon: <Wallet size={22} />, title: "Jamais d'avance", text: "Tu paies avec le produit en main, en espèces ou comme vous en convenez." },
              { icon: <ShieldAlert size={22} />, title: "Garde ton code secret", text: "Personne n'a besoin de ton code Wave ou Orange Money. Personne." },
              { icon: <MapPin size={22} />, title: "Un endroit passant", text: "Retrouvez-vous à l'école, en journée, là où il y a du monde." },
            ]}
          />

          <section id="probleme" className="mt-14 scroll-mt-32 rounded-[18px] bg-navy p-6 text-white sm:p-12">
            <h2 className="display text-3xl sm:text-5xl">Un problème avec ta commande ?</h2>
            <ol className="mt-7 grid gap-6 lg:grid-cols-3 lg:gap-10">
              {[
                { icon: <MessageCircle size={22} />, t: "Écris au vendeur", d: "Depuis ta commande. La plupart des soucis se règlent là.", l: <Link href="/commandes">Voir mes commandes</Link> },
                { icon: <Ban size={22} />, t: "Il ne répond pas ?", d: "Touche « Signaler un problème » sur la page du produit ou de la boutique. On peut suspendre sa boutique." },
                { icon: <Undo2 size={22} />, t: "Toujours bloqué ?", d: "Raconte-nous ce qui s'est passé, avec le numéro de la commande.", l: <Contact>Nous écrire</Contact> },
              ].map((x) => (
                <li key={x.t} className="flex gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-madd text-navy">{x.icon}</span>
                  <span>
                    <span className="block text-lg font-bold">{x.t}</span>
                    <span className="mt-1 block text-white/80">{x.d}</span>
                    {x.l && <span className="mt-2 block font-semibold underline underline-offset-4">{x.l}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-14 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
            <h2 className="display text-3xl sm:text-5xl">On nous demande souvent</h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold">
                    {f.q}
                    <span aria-hidden="true" className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-5 text-ink-soft [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </>
      }
    />
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="mt-4 flex gap-3.5">
      <span className="display grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-lg text-white">{n}</span>
      <span>
        <span className="block text-xl font-bold leading-tight">{title}</span>
        <span className="mt-1 block text-ink-soft">{text}</span>
      </span>
    </div>
  );
}
