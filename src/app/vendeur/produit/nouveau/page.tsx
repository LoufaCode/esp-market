import { Suspense } from "react";
import Link from "next/link";
import { getMyShop, requireViewer } from "@/lib/data";
import { ProductForm } from "@/components/ProductForm";
import { SellerFrame } from "../../SellerFrame";

export const metadata = { title: "Nouveau produit", robots: { index: false } };

export default function NewProductPage() {
  return (
    <SellerFrame title="Nouveau produit">
      <Suspense fallback={<div className="skeleton h-96 rounded-2xl" aria-busy="true" />}>
        <Body />
      </Suspense>
    </SellerFrame>
  );
}

async function Body() {
  const viewer = await requireViewer("/vendeur/produit/nouveau");
  const shop = await getMyShop(viewer);
  if (!shop || !["pending", "approved"].includes(shop.vendor.status)) {
    return (
      <p className="rounded-2xl bg-white p-5">
        Ouvre d&apos;abord ta boutique.{" "}
        <Link href="/vendeur" className="font-semibold text-madd-dark underline">
          Espace vendeur
        </Link>
      </p>
    );
  }
  return <ProductForm ownerId={viewer.id} />;
}
