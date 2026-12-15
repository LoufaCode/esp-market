"use client";

import { useEffect } from "react";

/**
 * Animations pilotées par le défilement, pour tout le site :
 * - [data-reveal] apparaît quand il entre à l'écran (une seule fois) ;
 * - l'en-tête (.site-header) prend une ombre après 8 px et replie la barre des catégories quand on descend.
 */
export function Motion() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute("data-shown", "");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not([data-shown])").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const h = document.querySelector(".site-header");
        if (h) {
          h.toggleAttribute("data-scrolled", y > 8);
          if (Math.abs(y - last) > 6) h.toggleAttribute("data-down", y > last && y > 160);
        }
        last = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
