import { PushSound } from "@/components/Push";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import localFont from "next/font/local";
import { Suspense } from "react";
import { BackRow } from "@/components/BackButton";
import { BottomNav, Header, HeaderShell } from "@/components/Chrome";
import { Footer } from "@/components/Footer";
import { GroupButton } from "@/components/GroupButton";
import { OrderSheet } from "@/components/OrderSheet";
import { StoreProvider, Track } from "@/components/StoreProvider";
import { Toasts } from "@/components/Toasts";
import { THEME_SCRIPT } from "@/lib/theme";
import { getCatalog } from "@/lib/server-catalog";
import { SITE_URL } from "@/lib/site";

// Servies et préchargées par nous, avec une police de secours aux mêmes dimensions : le texte ne bouge pas quand elles arrivent.
const texte = localFont({ src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2", weight: "100 1000", variable: "--police-texte" });
const titre = localFont({ src: "../../node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2", weight: "300 700", variable: "--police-titre" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ESP Market, le marché des étudiants de l'ESP",
  description: "Ce que vendent les étudiants de l'ESP : à manger, à boire, vêtements, parfums, accessoires. Commande en ligne, paie directement le vendeur.",
  // « ./ » : chaque page est sa propre adresse de référence, sans les filtres ni les traceurs.
  alternates: { canonical: "./" },
  openGraph: { siteName: "ESP Market", locale: "fr_SN", type: "website", images: [{ url: "/apercu.jpg?v=2", width: 1200, height: 630, alt: "ESP Market, le marché des étudiants de l'ESP" }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className={`h-full antialiased ${texte.variable} ${titre.variable}`}>
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <StoreProvider catalog={await getCatalog()}>
          <Suspense fallback={<HeaderShell />}>
            <Header />
          </Suspense>
          <Suspense>
            <BackRow />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Suspense>
            <Footer />
            <GroupButton />
            <BottomNav />
            <OrderSheet />
            <Toasts />
            <Track />
            <PushSound />
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
