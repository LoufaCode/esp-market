"use client";

import { actions, useStore } from "@/lib/store";

export function FollowButton({ vendorId, className = "" }: { vendorId: string; className?: string }) {
  const on = useStore().follows.includes(vendorId);
  return (
    <button onClick={() => actions.follow(vendorId)} className={`btn btn-ghost ${className}`} aria-pressed={on}>
      {on ? "Boutique suivie" : "Suivre"}
    </button>
  );
}
