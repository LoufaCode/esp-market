import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShopView } from "@/components/ShopView";
import { shopOg, shopPhotos } from "@/lib/og";
import { getCatalog } from "@/lib/server-catalog";

export async function generateMetadata({ params }: PageProps<"/v/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCatalog();
  const v = c.vendors.find((x) => x.slug === slug);
  if (!v) return { title: "Boutique | ESP Market", robots: { index: false } };
  return { title: `${v.shopName} | ESP Market`, description: v.bio, openGraph: { title: v.shopName, description: v.bio, siteName: "ESP Market", locale: "fr_SN", type: "website", images: [shopOg(v, shopPhotos(c.products, v.id))] } };
}

/** Dit à Next que le titre dépend de l'adresse : il est calculé à chaque visite. */
async function Dynamic() {
  await connection();
  return null;
}

export default function ShopPage() {
  return (
    <>
      <Suspense fallback={<div className="min-h-[70vh]" />}>
        <ShopView />
      </Suspense>
      <Suspense>
        <Dynamic />
      </Suspense>
    </>
  );
}
