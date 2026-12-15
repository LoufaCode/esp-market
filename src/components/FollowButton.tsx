"use client";

import { Check, Plus } from "lucide-react";
import { actions, useStore } from "@/lib/store";

export function FollowButton({ vendorId }: { vendorId: string }) {
  const s = useStore();
  const on = s.follows.includes(vendorId);
  return (
    <button
      onClick={() => actions.toggleFollow(vendorId)}
      className={`btn w-full ${on ? "btn-plain" : "btn-navy"}`}
      aria-pressed={on}
    >
      {on ? <Check size={17} /> : <Plus size={17} />}
      {on ? "Boutique suivie" : "Suivre la boutique"}
    </button>
  );
}
