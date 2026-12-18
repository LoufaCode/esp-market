"use client";

import { useRouter } from "next/navigation";
import { act } from "@/lib/store";
import { ShopForm } from "@/components/ShopForm";
import { SellerGate } from "@/components/SellerGate";

export default function EditShopPage() {
  const router = useRouter();
  return (
    <SellerGate title="Ma boutique">
      {(me) => (
        <div className="max-w-xl">
          {me.status === "active" && <p className="mb-5 text-sm text-ink-soft">Un nouveau nom ou un nouveau numéro s&apos;affiche après validation.</p>}
          <ShopForm
            key={me.id}
            initial={me}
            submit="Enregistrer"
            onSubmit={async (p) => {
              const ok = await act("save_shop", { p }, "Enregistré");
              if (ok) router.push("/vendeur");
              return !!ok;
            }}
          />
        </div>
      )}
    </SellerGate>
  );
}
