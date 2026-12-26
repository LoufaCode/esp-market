"use client";

import { Moon, Sun } from "lucide-react";

/** Bascule jour / nuit, dans « Mon compte » et en bas de page. Les deux états sont dans la page, le CSS montre le bon : rien ne clignote au chargement. */
export function ThemeButton({ className = "" }: { className?: string }) {
  const flip = () => {
    const go = () => window.espTheme?.(true);
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(go);
    else go();
  };
  return (
    <button type="button" onClick={flip} className={`text-left hover:underline ${className}`}>
      <span className="day-only flex items-center gap-3">
        <Moon size={20} className="opacity-70" aria-hidden="true" /> Passer en mode nuit
      </span>
      <span className="night-only items-center gap-3">
        <Sun size={20} className="opacity-70" aria-hidden="true" /> Passer en mode jour
      </span>
    </button>
  );
}
