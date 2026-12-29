"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { usePath } from "@/lib/path";

/** Pages vues depuis l'arrivée sur le site, pour les navigateurs sans « canGoBack ». */
const seen: string[] = [];

/** L'en-tête est sur toutes les pages : c'est lui qui retient le chemin parcouru. */
export function useSeen(path: string) {
  useEffect(() => {
    if (!path) return; // l'en-tête d'attente ne connaît pas encore l'adresse
    if (seen.at(-2) === path) seen.pop();
    else if (seen.at(-1) !== path) seen.push(path);
  }, [path]);
}

/**
 * Revient à la page d'avant. Arrivé par un lien WhatsApp, il n'y en a pas : on va à l'accueil, sans quitter le site.
 * « bar » : la version de la barre du bas, sous le pouce.
 */
export function BackButton({ bar }: { bar?: boolean }) {
  const router = useRouter();
  const back = () => {
    const nav = (window as { navigation?: { canGoBack?: boolean } }).navigation;
    if (nav?.canGoBack ?? seen.length > 1) router.back();
    else router.push("/");
  };
  return (
    <button
      type="button"
      onClick={back}
      className={
        bar
          ? "-mx-1 flex min-h-12 min-w-14 shrink-0 flex-col items-center justify-center gap-0.5 text-[11px] text-ink-soft active:scale-90"
          : "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-page pl-3 pr-4 text-[15px] font-semibold text-ink hover:text-madd-dark active:scale-95"
      }
    >
      <ArrowLeft size={bar ? 24 : 20} aria-hidden="true" />
      Retour
    </button>
  );
}

/** Pages sans retour ici : les onglets du bas, et celles qui ont déjà le leur (produit, boutique, discussion, espace vendeur). */
const NONE = /^\/($|(recherche|commandes|suivis|messages|vendeur|admin|p|v)(\/|$))/;

/** Le retour en haut des autres pages : compte, aide, avis, règles… */
export function BackRow() {
  const path = usePath();
  if (NONE.test(path)) return null;
  return (
    <div className="wrap -mb-1 pt-3">
      <BackButton />
    </div>
  );
}
