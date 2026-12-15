import type { CSSProperties } from "react";

/**
 * Attributs d'apparition au défilement. Motion.tsx ajoute data-shown côté navigateur, parfois avant
 * que React ait fini d'hydrater : suppressHydrationWarning évite le faux avertissement.
 */
export function rv(i = 0, kind?: "left" | "zoom") {
  return {
    "data-reveal": kind ?? "",
    style: { "--i": i } as CSSProperties,
    suppressHydrationWarning: true,
  };
}
