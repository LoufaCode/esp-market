"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Jaay } from "@/components/Jaay";

/** Erreur réseau ou serveur : message clair et bouton pour réessayer, sans détail technique. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-14 text-center">
      <Jaay pose="dodo" className="w-40" alt="" />
      <h1 className="text-2xl font-bold">Oups, la page n&apos;a pas pu se charger.</h1>
      <p className="text-ink-soft">Souvent c&apos;est le réseau. Vérifie ta connexion puis réessaie.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={reset} className="btn btn-madd">
          Réessayer
        </button>
        <Link href="/" className="btn btn-ghost">
          Accueil
        </Link>
      </div>
      {error.digest && <p className="text-xs text-ink-soft">Référence : {error.digest}</p>}
    </div>
  );
}
