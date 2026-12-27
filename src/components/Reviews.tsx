"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { rpc } from "@/lib/backend";
import { ago } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Review, Vendor } from "@/lib/types";
import { Jaay } from "./Jaay";

export function Stars({ n, size = 15 }: { n: number; size?: number }) {
  return (
    <span role="img" className="inline-flex" aria-label={`${n} sur 5`}>
      {[1, 2, 3, 4, 5].map((k) => (
        <Star key={k} size={size} className={k <= n ? "fill-madd text-madd" : "text-line"} />
      ))}
    </span>
  );
}

/** Avis de la boutique : seulement des clients qui ont récupéré leur commande. */
export function Reviews({ vendor: v, invite }: { vendor: Vendor; invite?: boolean }) {
  const { at } = useStore();
  const [list, setList] = useState<Review[]>([]);
  useEffect(() => {
    let on = true;
    if (v.ratings) rpc<Review[]>("shop_reviews", { p_shop: v.id }).then((r) => on && setList(r), () => {});
    return () => {
      on = false;
    };
  }, [v.id, v.ratings]);
  if (!list.length)
    return invite && !v.ratings ? (
      <section className="tone-peach relative mt-14 flex min-h-40 items-center overflow-hidden rounded-[18px] pl-5 pr-32 sm:pl-10 sm:pr-60">
        <div className="py-6">
          <h2 className="display text-3xl sm:text-4xl">Donne la première note</h2>
          <p className="mt-2 max-w-md">Commande chez {v.shopName}, puis dis ce que tu en as pensé. Ici, seuls les vrais clients notent.</p>
        </div>
        <Jaay pose="cherche" className="absolute -bottom-12 right-1 h-44 w-auto sm:-bottom-20 sm:right-12 sm:h-56" />
      </section>
    ) : null;
  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold">Avis sur {v.shopName}</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {v.rating === null ? "Clients qui ont reçu leur commande. La note s'affiche à partir de trois personnes." : `${Number(v.rating).toLocaleString("fr-FR")} sur 5, d'après ${v.ratings} clients qui ont reçu leur commande`}
      </p>
      <ul className="mt-4 grid gap-x-10 sm:grid-cols-2">
        {list.slice(0, 8).map((r) => (
          <li key={r.id} className="border-t border-line py-3 text-sm">
            <div className="flex items-center gap-2">
              <Stars n={r.rating} />
              <span className="font-medium">{r.author}</span>
              <span className="text-ink-soft">{ago(r.createdAt, at)}</span>
            </div>
            {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
            {r.reply && (
              <p className="mt-2 break-words rounded-[10px] bg-page p-2.5">
                <b>{v.firstName} :</b> {r.reply}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
