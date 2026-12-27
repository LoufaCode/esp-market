import type { Metadata } from "next";

export const metadata: Metadata = { title: "Catalogue | ESP Market", description: "Tout ce que vendent les étudiants de l'ESP : cherche, filtre par prix ou par boutique, commande." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
