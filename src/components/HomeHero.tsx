"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { isNoel } from "@/lib/saison";
import type { CategoryId, Product } from "@/lib/types";
import { NoelSign } from "./Noel";

/** Le bouton parle de ce qui compte à cette heure-ci. */
function moment(hour: number): { cat: CategoryId; button: string } {
  if (hour >= 5 && hour < 10) return { cat: "boissons", button: "Un café avant le cours ?" };
  if (hour >= 10 && hour < 15) return { cat: "manger", button: "On mange quoi ce midi ?" };
  if (hour >= 15 && hour < 19) return { cat: "manger", button: "Une petite faim ?" };
  return { cat: "manger", button: "On mange quoi ce soir ?" };
}

/** Ce que Jaay répond quand on le touche. */
const SAYS = ["Ñoo ci bon.", "Tu cherches quoi ?", "Hé, ça chatouille !", "Touche pas à ma poche.", "Bon… tu commandes ?"];

/** La grande photo : Jaay relie une vendeuse et un acheteur, sur le campus. */
export function HomeHero({ live }: { live: Product[] }) {
  const s = useStore();
  const [say, setSay] = useState(0);
  const now = moment(new Date(s.at).getUTCHours());
  // Rien à vendre dans le rayon du moment : on ne promet pas, on montre ce qu'il y a.
  const food = live.some((p) => p.category === now.cat);
  const noel = isNoel(s.at); // bonnets rouges pour tout le monde, jusqu'à la fin des fêtes
  const empty = s.ready && !live.length;

  return (
    <section className="hero">
      <div className="hero-scene">
        {(["day", "night"] as const).map((x) => {
          const f = `/marque/accueil${noel ? "-noel" : ""}${x === "night" ? "-nuit" : ""}`;
          return (
            // En différé, le navigateur ne télécharge que la photo visible (nuit.css).
            <picture key={x}>
              <source media="(max-width: 767px)" srcSet={`${f}-tel.webp`} width={900} height={1404} />
              <img src={`${f}.webp`} srcSet={`${f}-m.webp 1440w, ${f}.webp 2200w`} sizes="100vw" alt="Sur le terrain de basket de l'ESP, Jaay le kangourou donne la main à une vendeuse et à un acheteur" width={2200} height={1116} loading="lazy" fetchPriority="high" className={`${x} h-full w-full object-cover`} />
            </picture>
          );
        })}
        <button className="hero-jaay" aria-label="Faire parler Jaay" onClick={() => setSay((n) => n + 1)}>
          <span key={say} className="hero-say display" aria-live="polite" style={{ "--wait": say ? "0s" : "1.2s" } as React.CSSProperties}>
            {SAYS[say % SAYS.length]}
          </span>
        </button>
      </div>
      <div className="hero-text">
        {noel && <NoelSign />}
        <h1 className="display">
          {["Tu cherches ?", "Quelqu'un", "le vend."].map((line, i) => (
            <span key={line} className="hero-line" style={{ "--i": i } as React.CSSProperties}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        <div className="hero-more">
          <p>Commande ici, on te le remet sur le campus.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={empty ? "/vendeur" : food ? `/recherche?cat=${now.cat}` : "/recherche"} className="btn btn-madd btn-big group">
              {empty ? "Ouvrir ma boutique" : food ? now.button : "Voir ce qui se vend"}
              <ArrowRight size={20} className="transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
            <Link href={empty ? "/aide" : "/vendeur"} className="btn btn-white btn-big">
              {empty ? "Comment ça marche" : "Vendre"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
