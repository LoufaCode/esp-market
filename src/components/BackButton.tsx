"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

/** Pages vues depuis l'arrivée sur le site, pour les navigateurs sans « canGoBack ». */
const seen: string[] = [];

/** Revient à la page d'avant. Arrivé par un lien WhatsApp, il n'y en a pas : on va à l'accueil, sans quitter le site. */
export function BackButton({ path }: { path: string }) {
  const router = useRouter();
  useEffect(() => {
    if (!path) return; // l'en-tête d'attente ne connaît pas encore l'adresse
    if (seen.at(-2) === path) seen.pop();
    else if (seen.at(-1) !== path) seen.push(path);
  }, [path]);
  // L'accueil n'a rien derrière lui, et la discussion a sa propre flèche.
  if (!path || path === "/" || path.startsWith("/messages/")) return null;
  const back = () => {
    const nav = (window as { navigation?: { canGoBack?: boolean } }).navigation;
    if (nav?.canGoBack ?? seen.length > 1) router.back();
    else router.push(path.startsWith("/vendeur/") ? "/vendeur" : "/");
  };
  return (
    <button type="button" onClick={back} aria-label="Retour" title="Retour" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:text-madd-dark active:scale-90">
      <ArrowLeft size={24} aria-hidden="true" />
    </button>
  );
}
