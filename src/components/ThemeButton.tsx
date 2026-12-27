"use client";

import { Moon, Sun } from "lucide-react";

/** Bascule jour / nuit. Les deux états sont dans la page, le CSS montre le bon : rien ne clignote au chargement. */
export function ThemeButton() {
  const flip = () => {
    const go = () => window.espTheme?.(true);
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(go);
    else go();
  };
  return (
    <button onClick={flip} type="button" className="tilt flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 hover:text-madd-dark">
      <span className="day-only flex flex-col items-center gap-0.5">
        <Moon size={22} strokeWidth={1.8} aria-hidden="true" />
        <span>
          <span className="sr-only">Passer en mode </span>Nuit
        </span>
      </span>
      <span className="night-only flex flex-col items-center gap-0.5">
        <Sun size={22} strokeWidth={1.8} aria-hidden="true" />
        <span>
          <span className="sr-only">Passer en mode </span>Jour
        </span>
      </span>
    </button>
  );
}
