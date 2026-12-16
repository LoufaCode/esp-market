import { Suspense } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { deleteAccount } from "@/app/actions/shop";
import { requireViewer } from "@/lib/data";
import { ConfirmForm } from "@/components/ConfirmForm";

export const metadata = { title: "Mon compte", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto grid max-w-2xl gap-4 px-3 py-6 sm:px-4">
      <h1 className="text-2xl font-semibold">Mon compte</h1>
      <Suspense fallback={<div className="skeleton h-48 rounded-2xl" aria-busy="true" />}>
        <Body />
      </Suspense>
    </div>
  );
}

async function Body() {
  const v = await requireViewer("/compte");
  return (
    <>
      <section className="box grid gap-2 p-5">
        <p>
          Connecté avec <strong>{v.email}</strong>
        </p>
        <p className="text-sm text-ink-soft">
          {v.espVerified ? "Étudiant vérifié" : v.verificationRequested ? "Vérification demandée" : "Pas encore vérifié comme étudiant de l'ESP"}
          {v.role === "admin" ? " · administration" : ""}
          {v.status === "suspended" ? " · compte suspendu" : ""}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/vendeur" className="btn btn-ghost">
            Espace vendeur
          </Link>
          <Link href="/suivis" className="btn btn-ghost">
            Mes suivis
          </Link>
          <form action={signOut}>
            <button className="btn btn-navy">Se déconnecter</button>
          </form>
        </div>
      </section>
      <section className="box p-5" aria-labelledby="donnees">
        <h2 id="donnees" className="font-semibold">
          Tes données
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          On garde ton e-mail, ta boutique, tes produits, tes suivis et alertes. Rien n&apos;est vendu ni partagé. Détails dans la{" "}
          <Link href="/confidentialite" className="underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </section>
      <section className="rounded-2xl border border-[#f3c2c8] bg-white p-5" aria-labelledby="supprimer">
        <h2 id="supprimer" className="font-semibold text-bad">
          Supprimer mon compte
        </h2>
        <p className="mt-1 text-sm text-ink-soft">Supprime tout de suite ton compte, ta boutique, tes produits, tes photos, tes suivis et tes alertes. C&apos;est définitif.</p>
        <ConfirmForm action={deleteAccount} word="SUPPRIMER" button="Supprimer mon compte" />
      </section>
    </>
  );
}
