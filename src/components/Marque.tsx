import Link from "next/link";

/* ---------- La remise en main propre : Jaay tend le sac ---------- */

export function Handover() {
  return (
    <section className="rise relative mt-14 overflow-hidden rounded-[18px] tone-peach lg:min-h-[36rem]">
      <div className="p-6 pb-0 sm:p-12 sm:pb-0 lg:w-[46%] lg:pb-12 lg:pt-24">
        <h2 className="display text-[2.75rem] sm:text-7xl">Jaay ak jënd ci ESP !</h2>
        <p className="mt-4 max-w-sm text-lg">Ce que tu cherches est peut-être dans la salle d&apos;à côté.</p>
        <Link href="/aide" className="btn btn-navy mt-6">
          Comment ça marche
        </Link>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marque/remise.webp" srcSet="/marque/remise-m.webp 800w, /marque/remise.webp 1160w" sizes="(max-width: 1023px) min(100vw, 36rem), 46rem" alt="Jaay tend à un étudiant un sac orange : « Je l'ai pris sur ESP Market »" width={1160} height={905} loading="lazy" className="from-side ml-auto mt-5 w-full max-w-xl lg:absolute lg:bottom-[-2rem] lg:right-0 lg:mt-0 lg:h-[36rem] lg:w-auto lg:max-w-none xl:right-[5%]" />
    </section>
  );
}

/* ---------- La marque à l'ESP : des maquettes, et on le dit ---------- */

const GOODS = [
  { id: "sacs", alt: "Deux sacs en papier ESP Market, un brun et un orange", cls: "col-span-2 row-span-2" },
  { id: "tote", alt: "Un tote bag « Je l'ai pris sur ESP Market »", cls: "" },
  { id: "autocollants-2", alt: "Une planche d'autocollants ESP Market", cls: "" },
];

/** Tout en bas de l'accueil, pour ne pas gêner les produits. */
export function Goods() {
  return (
    <section className="rise mt-16 grid items-center gap-6 lg:grid-cols-[1fr_1.5fr] lg:gap-12">
      <div>
        <h2 className="display text-4xl sm:text-5xl">Bientôt dans tes mains ?</h2>
        <p className="mt-3 max-w-md text-ink-soft">Des sacs et des autocollants aux couleurs de l&apos;ESP. Pour l&apos;instant, ce sont des maquettes : rien n&apos;est encore imprimé.</p>
        <Link href="/avis" className="btn btn-ghost mt-5">
          Dis-nous lequel tu veux
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {GOODS.map((g) => (
          <div key={g.id} className={`goods relative aspect-square overflow-hidden rounded-[18px] ${g.cls}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/marque/${g.id}.webp`} alt={g.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-navy px-1.5 py-0.5 text-xs font-medium text-white">Maquette</span>
          </div>
        ))}
      </div>
    </section>
  );
}
