"use client";

import { useSyncExternalStore } from "react";
import { onMeasure, readMeasure, setMeasure } from "@/lib/store";

/** Refuser d'être compté (page « Tes données »). */
export function MeasureChoice() {
  const choice = useSyncExternalStore(onMeasure, readMeasure, () => "oui");
  return (
    <p>
      <button className="btn btn-ghost btn-sm" onClick={() => setMeasure(choice === "oui" ? "non" : "oui")}>
        {choice === "oui" ? "Ne pas compter mes visites" : "Compter de nouveau mes visites"}
      </button>
    </p>
  );
}
