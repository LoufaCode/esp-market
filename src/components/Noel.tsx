"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { imageUrl } from "@/lib/backend";
import { priceLabel } from "@/lib/catalog";
import { isNoel } from "@/lib/saison";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

/* La déco de Noël : tout ce fichier s'éteint seul après le 1er janvier (src/lib/saison.ts). */

type Vars = React.CSSProperties;
const COLORS = ["#ff3b30", "#ffc21a", "#2f8cff", "#34c759", "#ff7a1a"];
const useNoel = () => isNoel(useStore().at);

/* ---------- Couper les animations ---------- */

const CALM = "esp-market:calme";
const isCalm = () => {
  try {
    return localStorage.getItem(CALM) === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};
const onCalm = (cb: () => void) => {
  window.addEventListener(CALM, cb);
  return () => window.removeEventListener(CALM, cb);
};
const useCalm = () => useSyncExternalStore(onCalm, isCalm, () => false);

function CalmButton() {
  const calm = useCalm();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-calme", calm);
  }, [calm]);
  return (
    <button
      className="absolute right-2 top-2 z-20 rounded-md bg-navy/60 px-2.5 py-1.5 text-xs font-medium text-white/85 hover:bg-navy hover:text-white"
      onClick={() => {
        try {
          localStorage.setItem(CALM, calm ? "0" : "1");
        } catch {
          // navigation privée : tant pis, la neige continue
        }
        window.dispatchEvent(new Event(CALM));
      }}
    >
      {calm ? "Remettre la neige" : "Arrêter la neige"}
    </button>
  );
}

/* ---------- La guirlande sous le menu : elle se balance quand on défile ---------- */

const HANG: { x: number; bulb?: number; boule?: string }[] = [
  { x: 62, bulb: 0 },
  { x: 108, boule: "rouge" },
  { x: 146, bulb: 1 },
  { x: 182, boule: "jaune" },
  { x: 220, bulb: 2 },
  { x: 258, boule: "bleue" },
  { x: 300, bulb: 3 },
];
/* Les lumières clignotent par groupes : un calque par groupe, pas une animation par ampoule (sinon ça saccade sur un petit PC). */
const halo = (c: string, at: string, r: number) => `radial-gradient(${r}px at ${at}, #fff 0 8%, ${c} 22%, transparent)`;
/** La courbe dessinée dans branche.webp (une vague = 360 px). */
const sag = (x: number) => 6 + 30 * (1 - (x / 180 - 1) ** 2);

export function Garland() {
  const on = useNoel();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    let y = scrollY;
    let angle = 0;
    let speed = 0;
    let raf = 0;
    const step = () => {
      speed += -angle * 0.06 - speed * 0.07;
      angle = Math.max(-26, Math.min(26, angle + speed));
      el.style.setProperty("--sway", angle.toFixed(2));
      raf = Math.abs(angle) + Math.abs(speed) > 0.08 ? requestAnimationFrame(step) : 0;
    };
    const scroll = () => {
      if (!isCalm()) speed += Math.max(-4, Math.min(4, (scrollY - y) * 0.035));
      y = scrollY;
      el.toggleAttribute("data-haut", y > 160); // on lit : la guirlande se range sous le menu
      raf ||= requestAnimationFrame(step);
    };
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      removeEventListener("scroll", scroll);
      cancelAnimationFrame(raf);
    };
  }, [on]);
  if (!on) return null;
  return (
    <div ref={ref} className="garland" aria-hidden="true">
      <div className="garland-band">
        {Array.from({ length: 8 }, (_, w) => (
          <div key={w} className="garland-wave">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/noel/noeud.webp" alt="" width={46} height={16} className="absolute -left-[23px] top-0 z-10 max-w-none" />
            {HANG.map((h, i) => (
              <span key={i} className="hang" style={{ left: h.x, top: sag(h.x) + 5, "--k": 0.7 + ((i * 7 + w * 3) % 5) * 0.16 } as Vars}>
                {h.boule ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/noel/boule-${h.boule}.webp`} alt="" width={26} height={31} className="max-w-none" />
                ) : (
                  <i className="bulb" style={{ "--c": COLORS[h.bulb ?? 0] } as Vars} />
                )}
              </span>
            ))}
          </div>
        ))}
        {[0, 1].map((n) => (
          <i key={n} className="glow" style={{ animationDelay: `${-n * 1.2}s`, backgroundImage: HANG.filter((h) => h.bulb !== undefined && h.bulb % 2 === n).map((h) => halo(COLORS[h.bulb ?? 0], `${h.x}px ${sag(h.x) + 18}px`, 19)).join(",") }} />
        ))}
      </div>
    </div>
  );
}

/* ---------- La neige : elle s'écarte de la souris ---------- */

type Flake = { x: number; y: number; r: number; v: number; p: number; dx: number };

function Snow({ density = 1, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useCalm();
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    const box = c?.parentElement;
    if (!c || !g || !box) return;
    if (calm) {
      g.clearRect(0, 0, c.width, c.height);
      return;
    }
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let seen = false;
    let mx = -999;
    let my = -999;
    let flakes: Flake[] = [];
    const flake = (top: boolean): Flake => ({
      x: Math.random() * w,
      y: top ? -8 : Math.random() * h,
      r: 0.9 + Math.random() ** 2 * 3.4,
      v: 16 + Math.random() * 34,
      p: Math.random() * 6.3,
      dx: 0,
    });
    const size = () => {
      const d = Math.min(devicePixelRatio, 2);
      w = box.clientWidth;
      h = box.clientHeight;
      c.width = w * d;
      c.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      flakes = Array.from({ length: Math.min(110, Math.round((w * h * density) / 5200)) }, () => flake(false));
    };
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 30) return; // 30 images par seconde suffisent, la batterie dit merci
      const dt = Math.min(0.06, (t - last) / 1000);
      last = t;
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#fff";
      for (const f of flakes) {
        const ex = f.x - mx;
        const ey = f.y - my;
        const d2 = ex * ex + ey * ey;
        if (d2 < 6400) f.dx += (ex / Math.sqrt(d2 + 1)) * 26;
        f.dx *= 0.93;
        f.x += (Math.sin(t / 1300 + f.p) * 13 + f.dx) * dt;
        f.y += f.v * dt;
        if (f.y > h + 8) Object.assign(f, flake(true));
        g.globalAlpha = 0.45 + f.r / 8;
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, 7);
        g.fill();
      }
    };
    const toggle = () => {
      cancelAnimationFrame(raf);
      if (seen && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      const b = c.getBoundingClientRect();
      mx = e.clientX - b.left;
      my = e.clientY - b.top;
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      toggle();
    });
    const ro = new ResizeObserver(size);
    size();
    ro.observe(box);
    io.observe(box);
    box.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", toggle);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      box.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", toggle);
    };
  }, [calm, density]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/* ---------- Le sapin, avec ses lumières ---------- */

const LIGHTS = [[38, 17], [60, 25], [45, 33], [68, 37], [30, 41], [53, 45], [41, 54], [72, 52], [24, 60], [60, 63], [47, 70], [80, 68], [17, 74], [35, 79], [66, 79], [88, 77]];

function Tree({ className = "", lights, style, big }: { className?: string; lights?: boolean; style?: Vars; big?: boolean }) {
  return (
    <span className={`tree ${className}`} style={style} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/noel/sapin.webp" srcSet="/noel/sapin-s.webp 260w, /noel/sapin.webp 593w" sizes={big ? "(max-width: 639px) 120px, 300px" : "130px"} alt="" width={593} height={760} className="h-full w-full max-w-none" />
      {lights && (
        <>
          <i className="star-glow" />
          {[0, 1].map((n) => (
            <i key={n} className="sparks" style={{ animationDelay: `${-n * 1.5}s`, backgroundImage: LIGHTS.map(([x, y], i) => (i % 2 === n ? halo(COLORS[i % 5], `${x}% ${y}%`, 14) : "")).filter(Boolean).join(",") }} />
          ))}
        </>
      )}
    </span>
  );
}

function Gift({ n, className = "relative" }: { n: number; className?: string }) {
  return (
    <span className={`block ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/noel/cadeau-${n}-bas.webp`} alt="" className="block h-auto w-full max-w-none" width={300} height={326} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/noel/cadeau-${n}-haut.webp`} alt="" className="gift-lid absolute inset-0 h-auto w-full max-w-none" width={300} height={326} />
    </span>
  );
}

/* ---------- Le décor du haut de l'accueil ---------- */

const BULBS = [[-50, -73], [-36, -88], [-20, -104], [-6, -116], [10, -118], [26, -108], [39, -92], [52, -76], [-28, -70], [-11, -78], [8, -80], [26, -74], [-14, -50], [12, -44], [-12, -28], [13, -18]];

function Baobab({ x, s }: { x: number; s: number }) {
  return (
    <g transform={`translate(${x} 152) scale(${s})`}>
      <path d="M-19 4c5-22 4-44-2-60-9-6-22-6-32-16 12 3 20 2 28 5-5-9-14-13-19-25 9 8 17 10 24 20 0-13-4-20-1-33 4 10 5 20 8 31 4-12 3-22 10-34 0 14-2 24-2 35 7-9 13-17 23-23-5 11-12 17-15 27 9-4 17-3 29-8-9 11-21 13-29 20-7 17-8 40-3 61Z" fill="#101a3f" />
      {BULBS.map(([a, b], i) => (
        <circle key={i} cx={a} cy={b} r="3.1" fill={COLORS[i % 5]} opacity={i % 3 ? 0.95 : 0.5} />
      ))}
    </g>
  );
}

const Windows = ({ x, y, cols, rows }: { x: number; y: number; cols: number; rows: number }) =>
  Array.from({ length: cols * rows }, (_, i) =>
    (i * 7 + x) % 5 < 3 ? <rect key={i} x={x + (i % cols) * 17} y={y + Math.floor(i / cols) * 19} width="9" height="11" rx="1.5" fill="#ffc861" opacity={(i * 3 + x) % 4 ? 0.9 : 0.5} /> : null,
  );

/** Le campus la nuit : immeubles allumés et baobabs en guirlandes. */
function Campus() {
  return (
    <svg viewBox="0 0 1200 160" preserveAspectRatio="xMaxYMax slice" className="h-full w-full">
      <path d="M0 120q150-40 320-8t330-18 300 6 250-14v84H0Z" fill="#1b2a60" />
      <path d="M620 62h96v98h-96zM742 84h150v76H742zM1010 48h104v112h-104z" fill="#14204d" />
      <path d="M616 62q52-9 104 0v5H616zM738 84q78-9 158 0v5H738zM1006 48q56-9 112 0v5h-112z" fill="#e9f0ff" />
      <Windows x={632} y={78} cols={5} rows={4} />
      <Windows x={756} y={100} cols={8} rows={2} />
      <Windows x={1022} y={64} cols={5} rows={4} />
      <Baobab x={560} s={0.95} />
      <Baobab x={950} s={1.15} />
      <Baobab x={150} s={0.6} />
    </svg>
  );
}

const Drift = ({ d, fill, className }: { d: string; fill: string; className: string }) => (
  <svg viewBox="0 0 1200 100" preserveAspectRatio="none" className={`absolute bottom-[-2px] left-[-4%] w-[108%] ${className}`} aria-hidden="true">
    <path d={d} fill={fill} />
  </svg>
);

const STARS = Array.from({ length: 34 }, (_, i) => [(i * 37.7) % 100, (i * 23.3) % 58, 1 + ((i * 5) % 3) * 0.6]);
const Stars = () =>
  [0, 1].map((n) => (
    <svg key={n} className={`absolute inset-0 h-full w-full ${n ? "twinkle" : ""}`} aria-hidden="true">
      {STARS.map(([x, y, r], i) => (i % 2 === n ? <circle key={i} cx={`${x.toFixed(1)}%`} cy={`${y.toFixed(1)}%`} r={r} fill="#fff" /> : null))}
    </svg>
  ));

/** `narrow` : le bandeau partage la ligne avec « Bientôt fini », le décor laisse la place au titre. */
export function HeroScene({ narrow }: { narrow: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <div className="layer absolute inset-0" style={{ "--d": -6 } as Vars}>
        <Stars />
        <i className="moon" />
      </div>
      <div className={`layer absolute bottom-[14%] left-[-3%] h-[30%] w-[106%] ${narrow ? "" : "lg:h-[44%]"}`} style={{ "--d": -11 } as Vars}>
        <Campus />
      </div>
      <div className="layer absolute inset-0" style={{ "--d": 9 } as Vars}>
        <Drift className="h-[26%]" fill="#b9cdf2" d="M0 46q180-44 400-12t420-8 380 2v72H0Z" />
        <Tree className="bottom-[14%] right-[1%] h-[30%] sm:h-[36%]" />
      </div>
      <Tree big lights className={`layer bottom-[8%] right-[38%] h-[31%] sm:right-[29%] sm:h-[58%] ${narrow ? "" : "lg:right-[27%] lg:h-[80%]"}`} style={{ "--d": 14 } as Vars} />
      <div className="layer absolute inset-0" style={{ "--d": 20 } as Vars}>
        <Drift className="h-[19%]" fill="#f7faff" d="M0 34q210 30 430 2t410 6 360-14v72H0Z" />
      </div>
    </div>
  );
}

/** Devant Jaay : les cadeaux posés dans la neige, et la neige qui tombe. */
export function HeroFront() {
  return (
    <>
      <div aria-hidden="true" className="layer pointer-events-none absolute inset-0 z-[5]" style={{ "--d": 26 } as Vars}>
        <Gift n={1} className="absolute bottom-[3%] right-[40%] w-[8.5%] -rotate-3 max-sm:hidden" />
        <Gift n={3} className="absolute bottom-[1.5%] right-[34%] w-[6.5%] rotate-2 max-sm:hidden" />
        <Gift n={4} className="absolute bottom-[2%] right-[2%] w-[8%] min-w-9 rotate-3" />
      </div>
      <Snow className="z-[6]" />
      <CalmButton />
    </>
  );
}

/** Combien de jours avant Noël : une vraie date, pas un faux compte à rebours. */
export function NoelSign() {
  const d = new Date(useStore().at);
  const left = d.getUTCMonth() === 11 ? 25 - d.getUTCDate() : -7;
  return (
    <p className="display mb-3 text-lg text-[#ffc861] sm:text-2xl">
      {left > 1 ? `Noël dans ${left} jours` : left === 1 ? "Noël, c'est demain" : left === 0 ? "Joyeux Noël" : "Bonne année, l'ESP"}
    </p>
  );
}

/** Le bandeau suit la souris : chaque plan bouge un peu différemment. */
export function parallax(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType === "touch") return;
  const b = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
  e.currentTarget.style.setProperty("--my", (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
}

/* ---------- Quatre cadeaux à ouvrir ---------- */

const IDEAS = [
  { label: "Ta boutique", sub: "Ouvre-la pour 0 F", href: "/vendeur", img: "/mascotte/bravo-s.webp" },
  { label: "Un vœu", sub: "Il te manque quoi ?", href: "#voeu", img: "/mascotte/dodo-s.webp" },
  { label: "Le mode d'emploi", sub: "En quatre images", href: "/aide", img: "/mascotte/coucou-s.webp" },
  { label: "Ton avis", sub: "Il change le site", href: "/avis", img: "/mascotte/cafe-noel-s.webp" },
];

export function GiftShelf({ items }: { items: Product[] }) {
  const [open, setOpen] = useState<number[]>([]);
  // Un cadeau cache un vrai produit. Tant qu'il n'y en a pas, il cache quelque chose de vrai à faire sur le site.
  const gifts = items.length < 4 ? IDEAS : items.slice(0, 4).map((p) => ({ label: p.name, sub: priceLabel(p), href: `/p/${p.id}`, img: imageUrl(p.images[0]) }));
  return (
    <section className="rise mt-14">
      <h2 className="display text-center text-3xl sm:text-5xl">Ouvre un cadeau</h2>
      <p className="mt-2 text-center text-ink-soft">Une idée se cache dans chaque boîte.</p>
      <ul className="mx-auto mt-2 grid max-w-5xl grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 sm:gap-x-10">
        {gifts.map((g, i) => {
          const on = open.includes(i);
          return (
            <li key={i} className="gift relative pt-[40%]" data-open={on || undefined}>
              <Link href={g.href} tabIndex={on ? 0 : -1} aria-hidden={!on} className="gift-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.img} alt="" loading="lazy" className="aspect-square w-full rounded-lg bg-page object-cover" />
                <span className="mt-1.5 block truncate text-sm font-semibold">{g.label}</span>
                <span className="block truncate text-xs text-ink-soft">{g.sub}</span>
              </Link>
              {on &&
                Array.from({ length: 18 }, (_, k) => {
                  const a = (k / 18) * Math.PI * 2;
                  const to = { "--x": `${Math.round(Math.cos(a) * (70 + (k % 4) * 26))}px`, "--y": `${Math.round(Math.sin(a) * 70 - 90 - (k % 3) * 34)}px`, "--r": `${k * 97}deg`, background: COLORS[k % 5] };
                  return <i key={k} className="confetti" style={to as Vars} />;
                })}
              <button className="gift-box relative z-10 block w-full" aria-label={on ? `Cadeau ouvert : ${g.label}` : `Ouvrir le cadeau ${i + 1}`} disabled={on} onClick={() => setOpen((o) => [...o, i])}>
                <Gift n={i + 1} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- Le car rapide de Noël : il traverse la page quand on défile ---------- */

const INK = "#2a130c";

function Flower({ x, y, r, a, b }: { x: number; y: number; r: number; a: string; b: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="1.6">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
        <ellipse key={d} cx="0" cy={-r * 0.62} rx={r * 0.26} ry={r * 0.42} fill={d % 90 ? b : a} transform={`rotate(${d})`} />
      ))}
      <circle r={r * 0.28} fill="#fff4d6" />
    </g>
  );
}

function Wheel({ x }: { x: number }) {
  return (
    <svg viewBox="-38 -38 76 76" className="wheel" style={{ left: `${x}%` }}>
        <circle r="35" fill="#2b2b33" stroke={INK} strokeWidth="5" />
        <circle r="21" fill="#e8c14a" stroke={INK} strokeWidth="4" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M0-3 6-16H-6Z" fill="#d62f22" stroke={INK} strokeWidth="1.5" transform={`rotate(${a})`} />
        ))}
        <circle r="5" fill={INK} />
    </svg>
  );
}

function Car() {
  const rack = "M34 62V44m70 18V44m78 18V44m78 18V44m70 18V44m62 18V44M28 45h370";
  return (
    <>
    <div className="car-body">
    <svg viewBox="0 0 560 300" className="block w-full overflow-visible">
      <defs>
        <linearGradient id="phare">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".8" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </linearGradient>
        <clipPath id="vitre">
          <path d="M290-60h230v202H290Z" />
        </clipPath>
      </defs>
      <g>
        {/* le chargement : sapin couché, cadeaux */}
        <image href="/noel/sapin-s.webp" width="150" height="192" transform="translate(64 -44) rotate(-84 75 96)" />
        <image href="/noel/cadeau-2-bas.webp" x="262" y="-10" width="64" height="69" />
        <image href="/noel/cadeau-2-haut.webp" x="262" y="-10" width="64" height="69" />
        <image href="/noel/cadeau-3-bas.webp" x="322" y="0" width="54" height="59" />
        <image href="/noel/cadeau-3-haut.webp" x="322" y="0" width="54" height="59" />
        <path d={rack} stroke={INK} strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d={rack} stroke="#e8c14a" strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* la caisse */}
        <path d="M20 78q0-18 18-18h388q22 0 34 22l30 60q44 8 48 34l4 74q0 12-12 12H30q-12 0-12-12Z" fill="#ffc21a" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        <path d="M18 168h518l6 82q0 12-12 12H30q-12 0-12-12Z" fill="#1f62b8" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M18 160h517l2 16H18Z" fill="#f4f0e4" stroke={INK} strokeWidth="4" />
        {Array.from({ length: 21 }, (_, i) => (
          <path key={i} d={`M${24 + i * 24} 175l12-14 12 14Z`} fill={COLORS[i % 5]} stroke={INK} strokeWidth="1.5" />
        ))}
        {/* les vitres, et Jaay à la dernière */}
        {[40, 116, 192, 268].map((x) => (
          <g key={x}>
            <rect x={x} y="88" width="62" height="54" rx="8" fill="#16305f" stroke={INK} strokeWidth="5" />
            <path d={`M${x + 10} 130l24-34m-6 38 20-28`} stroke="#8fb8f0" strokeWidth="4" strokeLinecap="round" opacity=".6" />
          </g>
        ))}
        <path d="M344 88h80q10 0 15 10l22 44H344Z" fill="#16305f" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <g clipPath="url(#vitre)">
          <image href="/mascotte/danse-noel.webp" x="318" y="30" width="186" height="240" />
        </g>
        <path d="M342 143h120" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        {/* la peinture */}
        <Flower x={52} y={218} r={23} a="#ff7a1a" b="#ffc21a" />
        <Flower x={496} y={214} r={16} a="#34c759" b="#ffffff" />
        <text x="274" y="222" textAnchor="middle" fontFamily="var(--font-logo)" fontWeight="700" fontSize="40" fill="#ffe17a" stroke={INK} strokeWidth="7" paintOrder="stroke" letterSpacing="1">
          ESP MARKET
        </text>
        <path d="M166 244h214" stroke="#ff7a1a" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 12" />
        {/* phare, pare-chocs, guirlande, neige sur le toit */}
        <path d="M538 196l190-30v96l-190-34Z" fill="url(#phare)" />
        <circle cx="530" cy="208" r="13" fill="#fff3c4" stroke={INK} strokeWidth="5" />
        <path d="M500 258h54M8 258h30" stroke={INK} strokeWidth="13" strokeLinecap="round" />
        <path d="M500 258h54M8 258h30" stroke="#d9dde6" strokeWidth="6" strokeLinecap="round" />
        <path d="M22 62q60-12 122-3t130-3 156 4l12 10q-100-10-200-2T18 74Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
    {[0, 1].map((n) => (
      <svg key={n} viewBox="0 0 560 300" className="twinkle absolute inset-0 w-full" style={{ animationDelay: `${-n * 1.3}s` }}>
        {Array.from({ length: 10 }, (_, i) => (i % 2 === n ? <circle key={i} cx={36 + i * 32} cy={n ? 78 : 83} r="6" fill={COLORS[i % 5]} stroke={INK} strokeWidth="2" /> : null))}
      </svg>
    ))}
    </div>
    <Wheel x={20} />
    <Wheel x={77.5} />
    </>
  );
}

export function CarRoad() {
  const ref = useRef<HTMLElement>(null);
  const d = new Date(useStore().at);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Navigateurs sans animation au défilement : le car part quand on arrive dessus.
    const io = new IntersectionObserver(([e]) => e.isIntersecting && el.setAttribute("data-vu", ""), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} className="road">
      <Stars />
      <div aria-hidden="true" className="road-far">
        {[3, 15, 24, 39, 52, 66, 77, 91].map((x, i) => (
          <Tree key={x} className="bottom-0" style={{ left: `${x}%`, height: `${62 + ((i * 17) % 38)}%` }} />
        ))}
      </div>
      <div className="road-snow" aria-hidden="true" />
      <p className="road-text display">{d.getUTCMonth() === 0 || d.getUTCDate() > 25 ? "Bonne année, l'ESP !" : "Joyeux Noël, l'ESP !"}</p>
      <div className="road-car" aria-hidden="true">
        <Car />
      </div>
      <Snow density={0.7} />
    </section>
  );
}

/** Une lisière de sapins dans la neige, posée sur le pied de page. */
export function FooterForest() {
  if (!useNoel()) return null;
  return (
    <div aria-hidden="true" className="forest">
      {[2, 9, 21, 34, 47, 58, 72, 83, 93].map((x, i) => (
        <Tree key={x} lights={i % 4 === 1} className={`bottom-1 ${i % 2 ? "max-sm:hidden" : ""}`} style={{ left: `${x}%`, height: `${52 + ((i * 29) % 46)}%` }} />
      ))}
      <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-7 w-full sm:h-10">
        <path d="M0 22q150-30 330-8t300-4 270 4 300-8v34H0Z" fill="#dfe9fb" />
        <path d="M0 30q190-18 400-4t410-2 390-4v20H0Z" fill="#0f1a3c" />
      </svg>
    </div>
  );
}
