"use client";

import { useRouter } from "next/navigation";
import { actions } from "@/lib/store";
import { ShopForm } from "@/components/ShopForm";
import { SellerGate } from "@/components/SellerGate";

export default function EditShopPage() {
  const router = useRouter();
  return (
    <SellerGate title="Ma boutique">
      {(me) => (
        <div className="max-w-2xl rounded-2xl bg-white p-5 sm:p-6">
          <ShopForm
            key={me.id}
            initial={me}
            submit="Enregistrer"
            onSubmit={(d) => {
              actions.updateShop(me.id, d);
              router.push("/vendeur");
            }}
          />
        </div>
      )}
    </SellerGate>
  );
}
