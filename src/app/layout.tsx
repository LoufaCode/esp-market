import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Suspense } from "react";
import { BackInStock, BottomNav, Footer, Header, HeaderShell } from "@/components/Chrome";
import { Motion } from "@/components/Motion";

export const metadata: Metadata = {
  title: "ESP Market — le campus a son marché",
  description: "Trouve ce que vendent les étudiants de l'ESP et commande sur WhatsApp en un clic.",
};

export const viewport: Viewport = {
  themeColor: "#FF6B1A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<HeaderShell />}>
          <Header />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        <Motion />
        <Suspense>
          <BottomNav />
          <BackInStock />
        </Suspense>
      </body>
    </html>
  );
}
