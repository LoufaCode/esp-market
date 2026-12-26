"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { actions, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

/** Le cœur : posé sur la photo d'une vignette (petit), ou sur la fiche avec le nombre de personnes (grand). */
export function LikeButton({ product: p, big }: { product: Product; big?: boolean }) {
  const s = useStore();
  const on = s.likes.includes(p.id);
  const n = p.likes ?? 0;
  const [pop, setPop] = useState(0);
  if (s.shop?.id === p.vendorId) return null;
  return (
    <button
      className={`like ${big ? "like-big" : ""}`}
      aria-pressed={on}
      aria-label={`${on ? "Ne plus aimer" : "J'aime"} : ${p.name}`}
      onClick={() => {
        if (!on) setPop((x) => x + 1);
        void actions.like(p.id);
      }}
    >
      <span key={pop} className={pop && on ? "like-pop" : ""}>
        <Heart size={big ? 26 : 19} strokeWidth={2.2} aria-hidden="true" />
      </span>
      {big && n > 0 && <b>{n}</b>}
    </button>
  );
}
