"use client";

import Link from "next/link";
import { formatUntil, timeLeft } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { isNoel } from "@/lib/saison";
import type { CategoryId, Product } from "@/lib/types";
import { Jaay, type JaayPose } from "./Jaay";
import { HeroFront, HeroScene, NoelSign, parallax } from "./Noel";
import { Price, ProductImage } from "./ProductCard";

/** Jaay parle de ce qui compte à cette heure-ci. */
function moment(hour: number): { title: string; text: string; cat: CategoryId | null; button: string } {
  if (hour >= 5 && hour < 10) return { title: "Un café Touba avant le cours ?", text: "Commande maintenant, récupère-le avant d'entrer en classe.", cat: "boissons", button: "Voir les boissons" };
  if (hour >= 10 && hour < 15) return { title: "On mange quoi ce midi ?", text: "Commande avant la pause, c'est prêt quand tu arrives.", cat: "manger", button: "Voir les plats" };
  if (hour >= 15 && hour < 19) return { title: "Une petite faim ?", text: "Il reste de quoi tenir jusqu'à la fin des cours.", cat: "manger", button: "Voir ce qu'il reste" };
  return { title: "Un rapport à rendre demain ?", text: "Demande ton impression ce soir, récupère-la demain matin.", cat: "impression", button: "Voir les impressions" };
}

/** Rien à vendre dans le rayon du moment : on ne promet pas, on montre ce qu'il y a. */
const REST = { title: "Tu cherches quoi aujourd'hui ?", text: "Regarde ce que les étudiants vendent sur le campus.", cat: null, button: "Voir tout" };
/** Rien à vendre du tout : on invite à ouvrir la première boutique. */
const EMPTY = { title: "Tu vends quelque chose ?", text: "Ouvre ta boutique. C'est gratuit, et tu gères tout depuis ton téléphone.", cat: null, button: "Ouvrir ma boutique" };

export function HomeHero({ live }: { live: Product[] }) {
  const s = useStore();
  const now = moment(new Date(s.at).getUTCHours());
  const m = live.some((p) => p.category === now.cat) ? now : s.ready && !live.length ? EMPTY : REST;
  const noel = isNoel(s.at);
  const soon = live
    .filter((p) => p.until || (p.stock !== null && p.stock <= 5))
    .sort((a, b) => (a.until ?? "99").localeCompare(b.until ?? "99"))
    .slice(0, 3);
  const side = soon.length ? soon : [...live].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);

  return (
    <div className={`grid gap-4 ${side.length ? "lg:grid-cols-[1fr_330px]" : ""}`}>
      <section
        onPointerMove={noel ? parallax : undefined}
        className={`relative grid grid-cols-[1fr_38%] overflow-hidden rounded-[18px] sm:grid-cols-[1.25fr_1fr] ${noel ? "night min-h-[490px] text-white sm:min-h-[500px]" : "min-h-[300px] bg-madd text-navy sm:min-h-[400px]"}`}
      >
        {noel && <HeroScene narrow={side.length > 0} />}
        <div className={`z-10 flex flex-col items-start pl-5 sm:pl-12 ${noel ? "justify-start pb-8 pr-5 pt-12 max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-1 sm:justify-center sm:pb-24 sm:pr-0 sm:pt-7" : "justify-center py-7 sm:py-10"}`}>
          {noel && <NoelSign />}
          <h1 className={`display text-[2.35rem] ${noel && side.length > 0 ? "sm:text-[3.25rem]" : "sm:text-6xl lg:text-[4.25rem]"}`}>{m.title}</h1>
          <p className="mt-3 max-w-xs sm:max-lg:max-w-60 text-[15px] font-medium leading-snug sm:mt-4 sm:text-lg">{m.text}</p>
          <Link href={m === EMPTY ? "/vendeur" : m.cat ? `/recherche?cat=${m.cat}` : "/recherche"} className={`btn mt-5 sm:mt-7 sm:px-6 sm:py-3.5 ${noel ? "btn-madd" : "btn-navy"}`}>
            {m.button}
          </Link>
        </div>
        <div className="max-sm:col-start-2 max-sm:row-start-1 relative">
          <Jaay
            first
            pose={`${m.cat === "boissons" ? "cafe" : "danse"}${noel ? "-noel" : ""}` as JaayPose}
            alt={m.cat === "boissons" ? "Jaay, le kangourou d'ESP Market, savoure un café Touba" : "Jaay, le kangourou d'ESP Market, danse en tiaya patchwork et te salue"}
            className="hop absolute [--hop:45%] inset-x-[-100px] bottom-3 mx-auto h-[225px] w-auto max-w-none sm:bottom-4 sm:h-[370px]"
          />
        </div>
        {noel && <HeroFront />}
      </section>

      {side.length > 0 && (
        <section className="panel flex flex-col p-4 sm:p-5">
          <h2 className="text-lg font-bold">{soon.length ? "Bientôt fini" : "Vient d'arriver"}</h2>
          <ul className="mt-2 flex-1 divide-y divide-line">
            {side.map((p) => {
              const left = p.until ? timeLeft(p.until, s.at) : null;
              return (
                <li key={p.id}>
                  <Link href={`/p/${p.id}`} className="group flex items-center gap-3.5 py-3">
                    <ProductImage src={p.images[0]} alt="" eager className="h-[76px] w-[76px] shrink-0 rounded-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium group-hover:underline">{p.name}</span>
                      {p.priceFrom && <span className="text-sm">Dès </span>}
                      <Price value={p.price} />
                      <span className="block text-xs text-bad">
                        {p.stock !== null && p.stock <= 5 ? `Plus que ${p.stock}` : left && p.until ? `Jusqu'à ${formatUntil(p.until)}, encore ${left}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/recherche?dispo=1" className="more pt-1">
            Tout ce qui est dispo
          </Link>
        </section>
      )}
    </div>
  );
}
