"use client";

import { useOptimistic, useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { toggleFollow } from "@/app/actions/social";
import { toast } from "./Toast";
import { loginHref } from "./LoginHint";
import { useRouter } from "next/navigation";

export function FollowButton({ vendorId, following }: { vendorId: string; following: boolean }) {
  const router = useRouter();
  const [on, setOn] = useOptimistic(following);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          setOn(!on);
          const r = await toggleFollow(vendorId, !on);
          if (!r.ok) {
            if ("login" in r) return router.push(loginHref());
            toast(r.error, "error");
          }
        })
      }
      className={`btn w-full ${on ? "btn-plain" : "btn-navy"}`}
      aria-pressed={on}
    >
      {on ? <Check size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
      {on ? "Boutique suivie" : "Suivre la boutique"}
    </button>
  );
}
