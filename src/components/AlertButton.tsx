"use client";

import { useOptimistic, useTransition } from "react";
import { Bell, BellRing } from "lucide-react";
import { toggleAlert } from "@/app/actions/social";
import { toast } from "./Toast";
import { loginHref } from "./LoginHint";
import { useRouter } from "next/navigation";

/** « Me prévenir » : enregistré sur le serveur, la notification arrive sur tous les appareils connectés. */
export function AlertButton({ productId, active, className = "" }: { productId: string; active: boolean; className?: string }) {
  const router = useRouter();
  const [on, setOn] = useOptimistic(active);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          setOn(!on);
          const r = await toggleAlert(productId, !on);
          if (!r.ok) {
            if ("login" in r) return router.push(loginHref());
            toast(r.error, "error");
          } else if (r.message) toast(r.message);
        })
      }
      className={`btn ${on ? "btn-ghost" : "btn-madd"} ${className}`}
    >
      {on ? <BellRing size={19} aria-hidden="true" /> : <Bell size={19} aria-hidden="true" />}
      {on ? "Alerte activée" : "Me prévenir"}
    </button>
  );
}
