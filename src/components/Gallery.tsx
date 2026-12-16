"use client";

import { useState } from "react";
import { ProductImage } from "./ProductCard";

/** Photo principale (chargée en priorité, place réservée) + miniatures. */
export function Gallery({ paths, name, dim }: { paths: string[]; name: string; dim: boolean }) {
  const [i, setI] = useState(0);
  const cur = paths[i] ?? null;
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {paths.length > 1 && (
        <div className="flex gap-2 sm:flex-col">
          {paths.map((src, k) => (
            <button
              key={src}
              type="button"
              onClick={() => setI(k)}
              aria-label={`Photo ${k + 1} sur ${paths.length}`}
              aria-pressed={k === i}
              className={`overflow-hidden rounded-lg ring-2 ring-offset-2 ${k === i ? "ring-madd" : "opacity-80 ring-transparent hover:opacity-100"}`}
            >
              <ProductImage path={src} name="" sizes="64px" className="h-16 w-16" />
            </button>
          ))}
        </div>
      )}
      <ProductImage
        path={cur}
        name={name}
        priority
        dim={dim}
        sizes="(max-width: 1024px) 100vw, 480px"
        className="aspect-square w-full flex-1 rounded-xl sm:w-auto sm:self-start"
      />
    </div>
  );
}
