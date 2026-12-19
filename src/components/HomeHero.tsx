"use client";

import Link from "next/link";
import { formatUntil, timeLeft } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { isNoel } from "@/lib/saison";
import type { CategoryId, Product } from "@/lib/types";
import { Jaay, type JaayPose } from "./Jaay";
import { Price, ProductImage } from "./ProductCard";

/** Jaay parle de ce qui compte à cette heure-ci. */
function moment(hour: number): { title: string; text: string; cat: CategoryId; button: string } {
  if (hour >= 5 && hour < 10) return { title: "Un café Touba avant le cours ?", text: "Commande maintenant, récupère-le avant d'entrer en classe.", cat: "boissons", button: "Voir les boissons" };
  if (hour >= 10 && hour < 15) return { title: "On mange quoi ce midi ?", text: "Commande avant la pause, c'est prêt quand tu arrives.", cat: "manger", button: "Voir les plats" };
  if (hour >= 15 && hour < 19) return { title: "Une petite faim ?", text: "Il reste de quoi tenir jusqu'à la fin des cours.", cat: "manger", button: "Voir ce qu'il reste" };
  return { title: "Un rapport à rendre demain ?", text: "Demande ton impression ce soir, récupère-la demain matin.", cat: "impression", button: "Voir les impressions" };
}

export function HomeHero({ live }: { live: Product[] }) {
  const s = useStore();
  const m = moment(new Date(s.at).getUTCHours());
  const soon = live
    .filter((p) => p.until || (p.stock !== null && p.stock <= 5))
    .sort((a, b) => (a.until ?? "99").localeCompare(b.until ?? "99"))
    .slice(0, 3);
  const side = soon.length ? soon : [...live].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);

  return (
    <div className={`grid gap-4 ${side.length ? "lg:grid-cols-[1fr_330px]" : ""}`}>
      <section className="relative grid min-h-[300px] grid-cols-[1fr_38%] overflow-hidden rounded-[18px] bg-madd text-navy sm:min-h-[400px] sm:grid-cols-[1.25fr_1fr]">
        <div className="z-10 flex flex-col items-start justify-center py-7 pl-5 sm:py-10 sm:pl-12">
          <h1 className="display text-[2.35rem] sm:text-6xl lg:text-[4.25rem]">{m.title}</h1>
          <p className="mt-3 max-w-xs text-[15px] font-medium leading-snug sm:mt-4 sm:text-lg">{m.text}</p>
          <Link href={`/recherche?cat=${m.cat}`} className="btn btn-navy mt-5 sm:mt-7 sm:px-6 sm:py-3.5">
            {m.button}
          </Link>
        </div>
        <div className="relative">
          <Jaay
            first
            pose={`${m.cat === "boissons" ? "cafe" : "danse"}${isNoel(s.at) ? "-noel" : ""}` as JaayPose}
            alt={m.cat === "boissons" ? "Jaay, le kangourou d'ESP Market, savoure un café Touba" : "Jaay, le kangourou d'ESP Market, danse en tiaya patchwork et te salue"}
            className="hop absolute [--hop:45%] inset-x-[-100px] bottom-3 mx-auto h-[225px] w-auto max-w-none sm:bottom-4 sm:h-[370px]"
          />
        </div>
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
