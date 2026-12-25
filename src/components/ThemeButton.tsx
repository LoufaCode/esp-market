"use client";

import { Moon, Sun } from "lucide-react";
import { Objet } from "./Objet";

/** Bascule jour / nuit. Les deux états sont dans la page, le CSS montre le bon : rien ne clignote au chargement. */
export function ThemeButton({ noel = false }: { noel?: boolean }) {
  const flip = () => {
    const go = () => window.espTheme?.(true);
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(go);
    else go();
  };
  return (
    <button onClick={flip} className="tilt flex flex-col items-center gap-0.5 hover:text-madd-dark">
      <span className="day-only flex flex-col items-center gap-0.5">
        {noel ? <Objet n="nuit" /> : <Moon size={22} strokeWidth={1.8} aria-hidden="true" />}
        <span>
          <span className="sr-only">Passer en mode </span>Nuit
        </span>
      </span>
      <span className="night-only flex flex-col items-center gap-0.5">
        {noel ? <Objet n="jour" /> : <Sun size={22} strokeWidth={1.8} aria-hidden="true" />}
        <span>
          <span className="sr-only">Passer en mode </span>Jour
        </span>
      </span>
    </button>
  );
}
