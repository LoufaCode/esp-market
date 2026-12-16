"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Rangée qui défile à l'horizontale, avec flèches au survol sur ordinateur. */
export function Carousel({ children, className = "", label }: { children: React.ReactNode; className?: string; label?: string }) {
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

  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const arrow =
    "absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_8px_24px_rgb(15_26_60/0.2)] transition duration-300 hover:scale-110 sm:grid";

  return (
    <div className="group/row relative min-w-0 max-w-full">
      <div ref={ref} role="region" aria-label={label} tabIndex={0} className={`no-scrollbar relative snap-x snap-mandatory scroll-px-3 overflow-x-auto ${className}`}>
        {children}
      </div>
      <button
        onClick={() => go(-1)}
        aria-label="Défiler vers la gauche" tabIndex={-1}
        className={`${arrow} -left-4 ${edge.start ? "pointer-events-none opacity-0" : "opacity-0 group-hover/row:opacity-100"}`}
      >
        <ChevronLeft size={22} />
      </button>
      <button
        onClick={() => go(1)}
        aria-label="Défiler vers la droite" tabIndex={-1}
        className={`${arrow} -right-4 ${edge.end ? "pointer-events-none opacity-0" : "opacity-0 group-hover/row:opacity-100"}`}
      >
        <ChevronRight size={22} />
      </button>
    </div>
  );
}
