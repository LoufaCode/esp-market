import type { Metadata } from "next";

const title = "Ouvre ta boutique sur ESP Market";
const description = "Tes photos, tes prix, un seul lien à partager. C'est gratuit, et les clients te paient directement.";

/** L'aperçu du lien qu'on envoie aux vendeurs. */
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "ESP Market", locale: "fr_SN", type: "website", images: [{ url: "/apercu-vendeur.jpg", width: 1200, height: 630, alt: "Ouvre ta boutique sur ESP Market" }] },
};

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
