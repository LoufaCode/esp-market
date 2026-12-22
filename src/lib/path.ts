import { usePathname } from "next/navigation";

/** L'adresse de la page. Vercel prépare l'accueil sous le nom interne « /index » : c'est la même page que « / ». */
export function usePath() {
  const path = usePathname();
  return path === "/index" ? "/" : path;
}
