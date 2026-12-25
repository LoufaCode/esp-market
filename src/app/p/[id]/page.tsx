import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductView } from "@/components/ProductView";
import { priceLabel } from "@/lib/catalog";
import { productOg } from "@/lib/og";
import { getCatalog } from "@/lib/server-catalog";

/** Aperçu du lien dans WhatsApp : nom, prix et photo du produit. */
export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getCatalog();
  const p = c.products.find((x) => x.id === id);
  // Absent du catalogue (gardé une minute) : la page le dit, et Google ne garde pas la page vide.
  if (!p) return { title: "Produit introuvable | ESP Market", robots: { index: false } };
  const v = c.vendors.find((x) => x.id === p.vendorId);
  const description = `Vendu par ${v?.shopName}. ${p.description}`.trim();
  return {
    title: `${p.name}, ${priceLabel(p)} | ESP Market`,
    description,
    openGraph: { title: `${p.name}, ${priceLabel(p)}`, description, siteName: "ESP Market", locale: "fr_SN", type: "website", images: [productOg(p, v)] },
  };
}

/** Dit à Next que le titre dépend de l'adresse : il est calculé à chaque visite. */
async function Dynamic() {
  await connection();
  return null;
}

export default function ProductPage() {
  return (
    <>
      <Suspense fallback={<div className="min-h-[70vh]" />}>
        <ProductView />
      </Suspense>
      <Suspense>
        <Dynamic />
      </Suspense>
    </>
  );
}
