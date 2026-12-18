"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import type { User } from "@/lib/types";
import { Jaay } from "./Jaay";

/** Page réservée aux personnes connectées. */
export function Gate({ why, children }: { why: string; children: (user: User) => React.ReactNode }) {
  const s = useStore();
  const path = usePathname();
  if (s.user) return children(s.user);
  if (!s.ready) return <div className="min-h-[60vh]" />;
  return (
    <div className="wrap flex flex-col items-center py-14 text-center">
      <Jaay pose="coucou" className="w-36" />
      <p className="mt-6 max-w-sm text-xl font-bold">{why}</p>
      <Link href={`/connexion?next=${encodeURIComponent(path)}`} className="btn btn-madd mt-5">
        Se connecter
      </Link>
    </div>
  );
}
