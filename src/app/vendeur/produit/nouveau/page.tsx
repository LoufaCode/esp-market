"use client";

import { ProductForm } from "@/components/ProductForm";
import { SellerGate } from "@/components/SellerGate";

export default function NewProductPage() {
  return <SellerGate title="Nouveau produit">{(me) => <ProductForm vendorId={me.id} />}</SellerGate>;
}
