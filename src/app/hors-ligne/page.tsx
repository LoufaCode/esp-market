import Link from "next/link";
import { Jaay } from "@/components/Jaay";

export const metadata = { title: "Hors connexion", robots: { index: false } };

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-14 text-center">
      <Jaay pose="dodo" className="w-40" alt="" />
      <h1 className="text-2xl font-bold">Pas de connexion</h1>
      <p className="text-ink-soft">Cette page n&apos;a pas encore été enregistrée sur ton téléphone. Les pages que tu as déjà ouvertes restent consultables.</p>
      <Link href="/" className="btn btn-madd">
        Réessayer
      </Link>
    </div>
  );
}
