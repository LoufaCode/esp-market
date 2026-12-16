import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Suspense } from "react";
import { BottomNav, DemoBanner, Footer, Header, HeaderShell } from "@/components/Chrome";
import { Toaster } from "@/components/Toast";
import { Offline } from "@/components/Offline";
import { SITE_URL } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ESP Market — Tout le campus dans une poche", template: "%s · ESP Market" },
  description: "Trouve ce que vendent les étudiants de l'ESP et contacte-les sur WhatsApp en un clic. Paiement en main propre.",
  applicationName: "ESP Market",
  openGraph: { type: "website", locale: "fr_SN", siteName: "ESP Market" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0F1A3C",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        <Offline />
        <Suspense fallback={<HeaderShell />}>
          <Header />
        </Suspense>
        <DemoBanner />
        <main id="contenu" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <Suspense>
          <BottomNav />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
