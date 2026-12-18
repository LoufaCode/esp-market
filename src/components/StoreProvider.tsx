"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { InitialState, initialState, start, track } from "@/lib/store";
import type { Catalog } from "@/lib/types";

export function StoreProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const [seed] = useState(() => initialState(catalog));
  useEffect(() => {
    start(seed);
  }, [seed]);
  return <InitialState value={seed}>{children}</InitialState>;
}

/** Compte le visiteur du jour, et le produit s'il en regarde un. */
export function Track() {
  const path = usePathname();
  const product = path.startsWith("/p/") ? path.slice(3) : undefined;
  useEffect(() => track(product), [product]);
  return null;
}
