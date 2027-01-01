"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { Carousel } from "./Carousel";
import type { CategoryId } from "@/lib/types";
import { ProductImage } from "./ProductCard";

const COLORS = ["#ff3b30", "#ffc21a", "#2f8cff", "#34c759", "#ff7a1a"];
const SEEN = "esp-market:rayons";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-calme");

/**
 * Les catégories. Sur téléphone, trois seulement tiennent à l'écran : la rangée fait un aller-retour
 * la première fois qu'on la voit, et une ampoule par catégorie dit où l'on en est.
 */
export function Rayons({ noel, value, onPick }: { noel: boolean; value: CategoryId | null; onPick: (c: CategoryId | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<[number, number]>([0, 3]);

  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>("[data-rail]");
    if (!el) return;
    let x = el.scrollLeft;
    let angle = 0;
    let speed = 0;
    let swing = 0;
    let trip = 0;

    const sway = () => {
      speed += -angle * 0.055 - speed * 0.08;
      angle = Math.max(-22, Math.min(22, angle + speed));
      el.style.setProperty("--sway", angle.toFixed(2));
      swing = Math.abs(angle) + Math.abs(speed) > 0.08 ? requestAnimationFrame(sway) : 0;
    };
    const update = () => {
      const step = el.scrollWidth / CATEGORIES.length;
      setView([Math.round(el.scrollLeft / step), Math.round((el.scrollLeft + el.clientWidth) / step)]);
      if (!still()) {
        speed += Math.max(-3, Math.min(3, (el.scrollLeft - x) * 0.05));
        swing ||= requestAnimationFrame(sway);
      }
      x = el.scrollLeft;
    };
    const stop = () => {
      cancelAnimationFrame(trip);
      el.style.scrollSnapType = "";
    };
    const show = () => {
      const far = el.scrollWidth - el.clientWidth;
      try {
        if (sessionStorage.getItem(SEEN)) return;
        sessionStorage.setItem(SEEN, "1");
      } catch {
        return; // navigation privée : la rangée reste tranquille
      }
      if (still() || far < 40 || el.scrollLeft > 4) return;
      el.style.scrollSnapType = "none";
      const start = performance.now();
      const go = (t: number) => {
        const k = Math.min(1, Math.max(0, t - start) / 3000);
        el.scrollLeft = far * (0.5 - 0.5 * Math.cos(k * 2 * Math.PI));
        if (k < 1) trip = requestAnimationFrame(go);
        else stop();
      };
      trip = requestAnimationFrame(go);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        show();
      },
      { threshold: 0.75 },
    );
    io.observe(el);
    const events = ["pointerdown", "touchstart", "wheel", "keydown"];
    events.forEach((n) => el.addEventListener(n, stop, { passive: true }));
    el.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    const first = requestAnimationFrame(update);
    return () => {
      io.disconnect();
      stop();
      cancelAnimationFrame(swing);
      cancelAnimationFrame(first);
      events.forEach((n) => el.removeEventListener(n, stop));
      el.removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  return (
    <section ref={box} className={noel ? "" : "pt-6 sm:pt-8"}>
      <h2 className="sr-only">Catégories</h2>
      <Carousel className="-mx-4 flex gap-3 px-4 pb-4 sm:-mx-2 sm:gap-5 sm:px-2 xl:gap-3 2xl:gap-5">
        {CATEGORIES.map((c, i) => (
          <Link
            key={c.id}
            href={`/recherche?cat=${c.id}`}
            aria-current={value === c.id || undefined}
            onClick={(e) => {
              // On reste à l'accueil : la catégorie s'ouvre juste en dessous.
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onPick(value === c.id ? null : c.id);
            }}
            className={`group w-[6.2rem] shrink-0 snap-start text-center text-[15px] font-medium sm:w-[10.5rem] sm:text-lg xl:w-auto xl:min-w-0 xl:flex-1 xl:text-base 2xl:text-xl ${noel ? "ornament" : ""}`}
            style={{ "--cord": `${[28, 48, 36, 56, 32][i % 5]}px`, "--k": 0.7 + ((i * 7) % 5) * 0.15 } as React.CSSProperties}
          >
            <span className={`${noel ? "ball" : "block"} ${value === c.id ? "rayon-on" : ""}`}>
              <ProductImage tiny src={`/rayons/${c.id}.webp`} className={`aspect-square ${noel ? "rounded-full" : "rounded-xl"}`} />
            </span>
            <span className={`mt-1.5 block group-hover:underline ${value === c.id ? "font-bold" : ""}`}>{c.label}</span>
          </Link>
        ))}
      </Carousel>
      <div className="bulbs xl:!hidden" aria-hidden="true">
        {CATEGORIES.map((c, i) => (
          <i key={c.id} data-on={(i >= view[0] && i < view[1]) || undefined} style={{ "--c": noel ? COLORS[i % 5] : "var(--color-madd)" } as React.CSSProperties} />
        ))}
      </div>
    </section>
  );
}
