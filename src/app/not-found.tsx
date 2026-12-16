import Link from "next/link";
import { Jaay } from "@/components/Jaay";

export const metadata = { title: "Page introuvable", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-14 text-center">
      <Jaay pose="cherche" className="w-36" alt="" />
      <h1 className="text-2xl font-bold">On n&apos;a rien trouvé ici.</h1>
      <p className="text-ink-soft">Le produit ou la boutique a peut-être été retiré, ou le lien est incomplet.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn btn-madd">
          Retour à l&apos;accueil
        </Link>
        <Link href="/recherche" className="btn btn-ghost">
          Voir tous les produits
        </Link>
      </div>
    </div>
  );
}
