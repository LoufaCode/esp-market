import { Suspense } from "react";
import { redirect } from "next/navigation";
import { closeShop, updateShop } from "@/app/actions/shop";
import { getMyShop, requireViewer } from "@/lib/data";
import { displayWhatsApp } from "@/lib/validation";
import { ShopForm } from "@/components/ShopForm";
import { ConfirmForm } from "@/components/ConfirmForm";
import { SellerFrame } from "../SellerFrame";

export const metadata = { title: "Ma boutique", robots: { index: false } };

export default function EditShopPage() {
  return (
    <SellerFrame title="Ma boutique">
      <Suspense fallback={<div className="skeleton h-96 rounded-2xl" aria-busy="true" />}>
        <Body />
      </Suspense>
    </SellerFrame>
  );
}

async function Body() {
  const viewer = await requireViewer("/vendeur/boutique");
  const shop = await getMyShop(viewer);
  if (!shop) redirect("/vendeur");
  const v = shop.vendor;
  return (
    <div className="grid max-w-2xl gap-4">
      <div className="rounded-2xl bg-white p-5 sm:p-6">
        <ShopForm
          initial={{ shopName: v.shopName, firstName: v.firstName, promo: v.promo, bio: v.bio, whatsapp: displayWhatsApp(v.whatsapp), color: v.color }}
          submit="Enregistrer"
          action={updateShop}
        />
        <p className="mt-3 text-xs text-ink-soft">L&apos;adresse de ta boutique (/v/{v.slug}) ne change pas quand tu la renommes : les liens déjà partagés restent valables.</p>
      </div>
      <section className="rounded-2xl border border-[#f3c2c8] bg-white p-5 sm:p-6" aria-labelledby="fermer">
        <h2 id="fermer" className="font-semibold text-bad">
          Fermer ma boutique
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Ta boutique et tes produits disparaissent tout de suite du site. Les données sont supprimées définitivement après 30 jours. Pour une simple pause, utilise plutôt
          l&apos;interrupteur « Je vends aujourd&apos;hui ».
        </p>
        <ConfirmForm action={closeShop} word="FERMER" button="Fermer définitivement" />
      </section>
    </div>
  );
}
