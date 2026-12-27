"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Rangée qui défile à l'horizontale, avec flèches au survol sur ordinateur. */
export function Carousel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const arrow =
    "absolute top-[34%] z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-paper text-ink hover:border-ink sm:grid";

  return (
    <div className="relative">
      <div ref={ref} data-rail className={`no-scrollbar snap-x snap-mandatory scroll-px-3 overflow-x-auto ${className}`}>
        {children}
      </div>
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Précédent"
        className={`${arrow} -left-4 ${edge.start ? "!hidden" : ""}`}
      >
        <ChevronLeft size={22} />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label="Suivant"
        className={`${arrow} -right-4 ${edge.end ? "!hidden" : ""}`}
      >
        <ChevronRight size={22} />
      </button>
    </div>
  );
}
