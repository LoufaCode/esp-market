import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductView } from "@/components/ProductView";
import { imageUrl } from "@/lib/backend";
import { formatPrice } from "@/lib/catalog";
import { getCatalog } from "@/lib/server-catalog";

/** Aperçu du lien dans WhatsApp : nom, prix et photo du produit. */
export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getCatalog();
  const p = c.products.find((x) => x.id === id);
  if (!p) return { title: "Produit introuvable | ESP Market" };
  const v = c.vendors.find((x) => x.id === p.vendorId);
  const description = `Vendu par ${v?.shopName}. ${p.description}`.trim();
  return {
    title: `${p.name}, ${formatPrice(p.price)} | ESP Market`,
    description,
    openGraph: { title: `${p.name}, ${formatPrice(p.price)}`, description, images: p.images.slice(0, 1).map(imageUrl) },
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
