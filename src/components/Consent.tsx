"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { onMeasure, readMeasure, setMeasure } from "@/lib/store";

/** « oui », « non », null (pas encore répondu) ou undefined (page pas encore prête). */
const useMeasure = () => useSyncExternalStore(onMeasure, readMeasure, () => undefined);

/** Demandé une seule fois, et le site marche pareil si c'est non. */
export function Consent() {
  const choice = useMeasure();
  const path = usePathname();
  // Pas pendant qu'on lit les règles, se connecte ou achète.
  if (choice !== null || /^\/(p|connexion|confidentialite|conditions|regles|vendeur|admin)(\/|$)/.test(path)) return null;
  return (
    <div role="region" aria-label="Mesure des visites" className="toast-in fixed inset-x-3 bottom-20 z-30 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] border border-line bg-white p-3.5 text-sm shadow-lg sm:inset-x-auto sm:bottom-4 sm:left-4 sm:max-w-md">
      <p className="min-w-52 flex-1">
        On peut compter ta visite ? Sans ton nom, sans publicité.{" "}
        <Link href="/confidentialite" className="underline">
          Détails
        </Link>
      </p>
      <span className="flex gap-2">
        <button className="btn btn-ghost btn-sm" onClick={() => setMeasure("non")}>
          Non
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => setMeasure("oui")}>
          Oui
        </button>
      </span>
    </div>
  );
}

export function MeasureChoice() {
  const choice = useMeasure();
  return (
    <p className="flex flex-wrap items-center gap-3">
      <span className="font-medium">{choice === "oui" ? "Tu as dit oui." : choice === "non" ? "Tu as dit non." : "Tu n'as pas encore choisi."}</span>
      <button className="btn btn-ghost btn-sm" onClick={() => setMeasure(choice === "oui" ? "non" : "oui")}>
        {choice === "oui" ? "Ne plus compter mes visites" : "Compter mes visites"}
      </button>
    </p>
  );
}
