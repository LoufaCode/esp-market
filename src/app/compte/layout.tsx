import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mon compte | ESP Market", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
