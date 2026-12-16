import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data";
import { safeNext } from "@/lib/server/fingerprint";
import { LoginForm } from "./LoginForm";
import { Jaay } from "@/components/Jaay";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <div className="mx-auto grid max-w-md gap-4 px-3 py-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Connexion</h1>
          <p className="mt-1 text-ink-soft">Sans mot de passe : on t&apos;envoie un code par e-mail.</p>
        </div>
        <Jaay pose="coucou" className="w-20 shrink-0" alt="" />
      </div>
      <Suspense fallback={<div className="box h-48" aria-busy="true" />}>
        <Gate searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Gate({ searchParams }: { searchParams: PageProps<"/connexion">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(Array.isArray(sp.next) ? sp.next[0] : sp.next, "/vendeur");
  if (await getViewer()) redirect(next);
  return <LoginForm next={next} />;
}
