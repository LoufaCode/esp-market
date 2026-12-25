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
  { id: "sacs", w: 1000, h: 1000, alt: "Deux sacs en papier ESP Market, un orange avec le sourire du logo et un en kraft", cls: "col-span-2 aspect-[3/2] [&_img]:object-[50%_60%] md:row-span-2 md:aspect-auto" },
  { id: "tote", w: 800, h: 635, alt: "Un tote bag « Je l'ai pris sur ESP Market »", cls: "aspect-square" },
  { id: "badges", w: 900, h: 900, alt: "Six badges à épingle ESP Market accrochés sur un sac à dos", cls: "aspect-square" },
  { id: "bouteille", w: 800, h: 727, alt: "Une bouteille avec l'étiquette ESP Market", cls: "aspect-square" },
  { id: "autocollants-2", w: 900, h: 900, alt: "Une planche d'autocollants ESP Market", cls: "aspect-square" },
];

export function Goods() {
  return (
    <section className="mt-14">
      <h2 className="display text-3xl sm:text-5xl">Bientôt dans tes mains ?</h2>
      <p className="mt-2 max-w-xl text-ink-soft">Des sacs, des badges, des autocollants : voilà ce qu&apos;on imagine pour l&apos;ESP. Ce sont des maquettes, rien n&apos;est encore imprimé. Dis-nous lequel tu voudrais en premier.</p>
      <div className="rise-row mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {GOODS.map((g) => (
          <div key={g.id} className={`goods overflow-hidden rounded-[18px] ${g.cls}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/marque/${g.id}.webp`} alt={g.alt} width={g.w} height={g.h} loading="lazy" className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
    </section>
  );
}
