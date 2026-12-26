"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { UserError, MODE, signIn, signInLocal } from "@/lib/backend";
import { refresh, toast, useStore } from "@/lib/store";
import { GoogleLogo } from "@/components/GoogleLogo";
import { Jaay } from "@/components/Jaay";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Login />
    </Suspense>
  );
}

function Login() {
  const s = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("next") ?? "/";
  // Seulement une page de ce site.
  const next = /^\/(?![/\\])/.test(raw) ? raw : "/";
  const [busy, setBusy] = useState(false);
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    if (s.user) router.replace(next);
  }, [s.user, next, router]);
  useEffect(() => {
    // Google refuse la connexion dans le navigateur intégré d'Instagram, Facebook et TikTok.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInApp(/Instagram|FBAN|FBAV|musical_ly|TikTok/i.test(navigator.userAgent));
  }, []);

  return (
    <div className="wrap flex flex-col items-center py-10 text-center sm:py-16">
      <Jaay pose="coucou" className="hop w-40" />
      <h1 className="display mt-6 text-4xl">Content de te voir</h1>
      <p className="mt-2 max-w-sm text-ink-soft">Connecte-toi pour commander, suivre tes boutiques ou vendre.</p>
      {params.get("error") && <p className="mt-4 text-sm text-bad">Google n&apos;a pas terminé la connexion. Réessaie.</p>}
      {inApp && <p className="mt-4 max-w-sm rounded-[10px] bg-madd-soft p-3 text-sm">Ouvre cette page dans Chrome ou Safari : Google bloque la connexion depuis cette application.</p>}

      {MODE === "supabase" && (
        <button
          className="btn mt-6 w-full max-w-xs gap-3 border border-[#747775] bg-white py-3.5 text-[#1f1f1f]"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await signIn(next);
            } catch (e) {
              toast(e instanceof UserError ? e.message : "La connexion n'a pas marché. Réessaie.", true);
              setBusy(false);
            }
          }}
        >
          <GoogleLogo />
          {busy ? "Un instant…" : "Continuer avec Google"}
        </button>
      )}
      {MODE === "local" && <LocalAccounts />}
      {MODE === "absent" && <p className="mt-6 rounded-[10px] bg-page p-4 text-sm">Le site n&apos;est pas encore relié à sa base de données.</p>}
      <p className="mt-5 text-xs text-ink-soft">
        En continuant, tu acceptes les{" "}
        <Link href="/conditions" className="underline">
          conditions d&apos;utilisation
        </Link>
        . Voici ce qu&apos;on fait de{" "}
        <Link href="/confidentialite" className="underline">
          tes données
        </Link>
        .
      </p>
    </div>
  );
}

/** Développement seulement : entrer dans un compte d'essai. */
function LocalAccounts() {
  const [list, setList] = useState<{ id: string; name: string; role: string }[]>([]);
  useEffect(() => {
    fetch("/api/local")
      .then((r) => r.json())
      .then(setList);
  }, []);
  return (
    <div className="mt-6 grid w-full max-w-xs gap-2">
      {list.map((a) => (
        <button
          key={a.id}
          className="btn btn-ghost btn-sm justify-between"
          onClick={() => {
            signInLocal(a.id);
            void refresh();
          }}
        >
          {a.name} <span className="font-normal text-ink-soft">{a.role}</span>
        </button>
      ))}
    </div>
  );
}
