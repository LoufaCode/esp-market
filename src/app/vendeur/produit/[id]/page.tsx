"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { ProductForm } from "@/components/ProductForm";
import { SellerGate } from "@/components/SellerGate";

export default function EditProductPage() {
  return (
    <Suspense>
      <EditProductView />
    </Suspense>
  );
}

function EditProductView() {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  return (
    <SellerGate title="Modifier le produit">
      {(me) => {
        const p = s.products.find((x) => x.id === id && x.vendorId === me.id);
        return p ? (
          <ProductForm key={p.id} vendorId={me.id} product={p} />
        ) : (
          <p className="rounded-2xl bg-white p-5">Ce produit n&apos;est pas dans ta boutique.</p>
        );
      }}
    </SellerGate>
  );
}
