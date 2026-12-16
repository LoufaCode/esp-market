import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getMyShop, requireViewer } from "@/lib/data";
import { ProductForm } from "@/components/ProductForm";
import { SellerFrame } from "../../SellerFrame";

export const metadata = { title: "Modifier le produit", robots: { index: false } };

export default function EditProductPage({ params }: PageProps<"/vendeur/produit/[id]">) {
  return (
    <SellerFrame title="Modifier le produit">
      <Suspense fallback={<div className="skeleton h-96 rounded-2xl" aria-busy="true" />}>
        <Body params={params} />
      </Suspense>
    </SellerFrame>
  );
}

async function Body({ params }: { params: PageProps<"/vendeur/produit/[id]">["params"] }) {
  const { id } = await params;
  const viewer = await requireViewer(`/vendeur/produit/${id}`);
  const shop = await getMyShop(viewer);
  // Seulement les produits de SA boutique (la base refuserait de toute façon la modification).
  const product = shop?.products.find((p) => p.id === id);
  if (!product) notFound();
  return <ProductForm key={product.id} product={product} ownerId={viewer.id} />;
}
