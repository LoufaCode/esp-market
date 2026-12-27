import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nous écrire | ESP Market", description: "Une idée, un souci, un partenariat : écris à l'équipe d'ESP Market." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
