"use client";

import { useEffect, useRef, useState } from "react";

/** Photo qui apparaît en fondu une fois chargée (le cadre parent montre un reflet en attendant). */
export function Img({ src, alt = "", className = "", eager = false }: { src: string; alt?: string; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    // Image déjà en cache : onLoad a pu passer avant l'hydratation.
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
  }, [src]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onLoad={() => setLoaded(true)}
      data-loaded={loaded ? "" : undefined}
      className={`img-load ${className}`}
    />
  );
}
