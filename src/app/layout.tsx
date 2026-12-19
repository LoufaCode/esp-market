import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Suspense } from "react";
import { BottomNav, Header, HeaderShell } from "@/components/Chrome";
import { Consent } from "@/components/Consent";
import { Footer } from "@/components/Footer";
import { OrderSheet } from "@/components/OrderSheet";
import { StoreProvider, Track } from "@/components/StoreProvider";
import { Toasts } from "@/components/Toasts";
import { getCatalog } from "@/lib/server-catalog";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3100"),
  title: "ESP Market, le marché des étudiants de l'ESP",
  description: "Ce que vendent les étudiants de l'ESP : à manger, à boire, impressions, fournitures. Commande en ligne, paie en main propre.",
  openGraph: { siteName: "ESP Market", locale: "fr_SN", type: "website", images: [{ url: "/apercu.jpg", width: 1200, height: 630, alt: "ESP Market, le marché des étudiants de l'ESP" }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <StoreProvider catalog={await getCatalog()}>
          <Suspense fallback={<HeaderShell />}>
            <Header />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Suspense>
            <Footer />
            <Consent />
            <BottomNav />
            <OrderSheet />
            <Toasts />
            <Track />
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
