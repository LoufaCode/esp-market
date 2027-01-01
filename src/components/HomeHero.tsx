"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { isNewYear } from "@/lib/saison";
import type { CategoryId, Product } from "@/lib/types";
import { Fireworks } from "./Fireworks";
import { WhatsAppIcon } from "./icons";

/** Le bouton parle de ce qui compte à cette heure-ci. */
function moment(hour: number): { cat: CategoryId; button: string } {
  if (hour >= 5 && hour < 10) return { cat: "boissons", button: "Un café avant le cours ?" };
  if (hour >= 10 && hour < 15) return { cat: "manger", button: "On mange quoi ce midi ?" };
  if (hour >= 15 && hour < 19) return { cat: "manger", button: "Une petite faim ?" };
  return { cat: "manger", button: "On mange quoi ce soir ?" };
}

/** Ce que Jaay répond quand on le touche. */
const SAYS = ["Tu cherches quoi ?", "Hé, ça chatouille !", "Touche pas à ma poche.", "Bon… tu commandes ?"];

const EVERY = 7000;
const REDUCE = "(prefers-reduced-motion: reduce)";
const noMotion = () => matchMedia(REDUCE).matches;
const onMotion = (cb: () => void) => {
  const m = matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Le haut de l'accueil : la grande scène d'abord, puis le groupe et la vente. Avance seul, s'arrête dès qu'on y touche. */
export function HomeHero({ live }: { live: Product[] }) {
  const s = useStore();
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const over = useRef(false);
  // Les images des autres diapos attendent que la première soit là : elles lui prenaient le réseau.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const done = () => setLoaded(true);
    const t = setTimeout(done, document.readyState === "complete" ? 0 : 5000);
    addEventListener("load", done, { once: true });
    return () => {
      clearTimeout(t);
      removeEventListener("load", done);
    };
  }, []);
  const poses = loaded || at > 0;
  const wishes = isNewYear(s.at);
  const slides = [
    ...(wishes ? [{ id: "voeux", label: "Bonne année 2027", dark: true, el: <Wishes live={live} /> }] : []),
    { id: "photo", label: "ESP Market", dark: true, el: <Scene live={live} first={!wishes} /> },
    { id: "groupe", label: "Le groupe WhatsApp", dark: false, el: <Group pose={poses} /> },
    ...(s.shop ? [] : [{ id: "vendre", label: "Vendre", dark: false, el: <Sell pose={poses} /> }]),
  ];
  const count = slides.length;
  const go = (i: number) => rail.current?.scrollTo({ left: ((i + count) % count) * rail.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = rail.current;
      if (!el || over.current || document.hidden || window.scrollY > 250) return;
      el.scrollTo({ left: ((Math.round(el.scrollLeft / el.clientWidth) + 1) % count) * el.clientWidth, behavior: "smooth" });
    }, EVERY);
    return () => clearInterval(t);
  }, [auto, count]);

  const still = useSyncExternalStore(onMotion, noMotion, () => false);
  const pick = (i: number) => {
    setAuto(false);
    go(i);
  };
  return (
    <section aria-roledescription="carrousel" aria-label="À la une" className="hero-wrap" onMouseEnter={() => (over.current = true)} onMouseLeave={() => (over.current = false)} onFocusCapture={(e) => !(e.target as HTMLElement).closest("[data-pause]") && setAuto(false)}>
      <div ref={rail} className="hero-rail no-scrollbar" onTouchStart={() => setAuto(false)} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {slides.map((x, i) => (
          <div key={x.id} role="group" data-on={i === at || undefined} aria-roledescription="diapo" aria-label={`${i + 1} sur ${count} : ${x.label}`} inert={i !== at}>
            {x.el}
          </div>
        ))}
      </div>
      <div className="hero-nav" data-dark={slides[at]?.dark ? undefined : true}>
        <button aria-label="Diapo précédente" onClick={() => pick(at - 1)} className="arrow">
          <ChevronLeft size={22} />
        </button>
        {slides.map((x, i) => (
          <button key={x.id} aria-label={x.label} aria-current={i === at || undefined} onClick={() => pick(i)}>
            <i />
          </button>
        ))}
        <button aria-label="Diapo suivante" onClick={() => pick(at + 1)} className="arrow">
          <ChevronRight size={22} />
        </button>
        {!still && (
          <button type="button" data-pause aria-label={auto ? "Arrêter le défilement" : "Relancer le défilement"} onClick={() => setAuto(!auto)}>
            {auto ? <Pause size={16} className="fill-current" /> : <Play size={16} className="fill-current" />}
          </button>
        )}
      </div>
    </section>
  );
}

function Group({ pose }: { pose: boolean }) {
  return (
    <div className="hero hero-flat" style={{ "--flat": "#25d366" } as React.CSSProperties}>
      <span className="hero-logo" aria-hidden="true">
        <WhatsAppIcon size={100} />
      </span>
      {pose && (
        <div className="hero-card" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/accueil/groupe.webp" srcSet="/accueil/groupe-s.webp 520w, /accueil/groupe.webp 900w" sizes="(max-width: 767px) 62vw, 36vw" alt="" width={900} height={1008} draggable={false} />
        </div>
      )}
      <div className="hero-text">
        <h2 className="display">
          Viens dans
          <br /> le groupe.
        </h2>
        <div className="hero-more">
          <p>Les nouveautés, tes questions, tes idées. On te répond là-bas.</p>
          <a href="/whatsapp" target="_blank" rel="noreferrer" className="btn btn-navy btn-big mt-5">
            <WhatsAppIcon size={24} /> Rejoindre sur WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

function Sell({ pose }: { pose: boolean }) {
  return (
    <div className="hero hero-flat" style={{ "--flat": "#ffc21a" } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pose && <img src="/accueil/debout.webp" srcSet="/accueil/debout-s.webp 420w, /accueil/debout.webp 720w" sizes="(max-width: 767px) 50vw, 32vw" alt="" className="hero-pose" draggable={false} />}
      <div className="hero-text">
        <h2 className="display">
          Tu vends
          <br /> quelque chose ?
        </h2>
        <div className="hero-more">
          <p>Ouvre ta boutique. C&apos;est gratuit, et tu gères tes commandes depuis ton téléphone.</p>
          <Link href="/vendeur" className="btn btn-navy btn-big mt-5">
            Ouvrir ma boutique
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Le bouton des grandes scènes : il mène au rayon du moment. */
function Go({ live }: { live: Product[] }) {
  const s = useStore();
  const now = moment(new Date(s.at).getUTCHours());
  // Rien à vendre dans le rayon du moment : on ne promet pas, on montre ce qu'il y a.
  const food = live.some((p) => p.category === now.cat);
  const empty = s.ready && !live.length;
  return (
    <div className="scene-go">
      <Link href={empty ? "/vendeur" : food ? `/recherche?cat=${now.cat}` : "/recherche"} className="btn btn-madd btn-big group">
        {empty ? "Ouvrir ma boutique" : food ? now.button : "Voir les produits"}
        <ArrowRight size={20} className="transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** Les vœux, jusqu'au 10 janvier : tout le campus fête 2027 avec Jaay, sous les feux d'artifice. */
function Wishes({ live }: { live: Product[] }) {
  return (
    <div className="hero wishes">
      <Fireworks />
      <h2 className="display wishes-title">
        <span className="wishes-say">Bonne </span>
        <span className="wishes-say">année</span>
        <span className="sr-only"> 2027</span>
        <span className="wishes-year" aria-hidden="true">
          {["2", "0", "2", "7"].map((n, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}>
              {n}
            </span>
          ))}
        </span>
      </h2>
      <div className="wishes-crowd">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/accueil/fete.webp" srcSet="/accueil/fete-s.webp 760w, /accueil/fete.webp 1500w" sizes="(max-width: 767px) 150vw, 75vw" alt="Jaay, bras en l'air, fête la nouvelle année avec les étudiants" width={1500} height={844} fetchPriority="high" draggable={false} />
        <i style={{ left: "21.9%", top: "47.7%" }} />
        <i style={{ left: "90.2%", top: "40.5%" }} />
      </div>
      <Go live={live} />
    </div>
  );
}

/** Un bras, un produit, un rayon. Les largeurs et les hauteurs viennent des images découpées. */
const ARMS: { id: string; side: "l" | "r"; cat: CategoryId; w: number; h: number }[] = [
  { id: "crepe", side: "l", cat: "manger", w: 701, h: 397 },
  { id: "basket", side: "r", cat: "chaussures", w: 670, h: 358 },
  { id: "parfum", side: "l", cat: "parfums", w: 584, h: 397 },
  { id: "sac", side: "r", cat: "accessoires", w: 601, h: 520 },
  { id: "gaufre", side: "l", cat: "manger", w: 633, h: 289 },
  { id: "montre", side: "r", cat: "accessoires", w: 547, h: 298 },
];

/** La grande scène : tout le campus tend ses produits à Jaay. Le toucher relance la bousculade. */
function Scene({ live, first }: { live: Product[]; first: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [say, setSay] = useState(0);

  // Sur ordinateur, la scène suit un peu la souris : les bras de devant bougent plus que Jaay.
  useEffect(() => {
    const el = box.current;
    if (!el || !matchMedia("(hover: hover)").matches || noMotion()) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        el.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    };
    el.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <div ref={box} className="hero scene">
      <div className="scene-title">
        <h1 className="display">
          {["Tout est là,", "à l'ESP."].map((line, i) => (
            <span key={line} className="hero-line" style={{ "--i": i } as React.CSSProperties}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
      </div>

      <button className="scene-jaay" onClick={() => setSay((n) => n + 1)}>
        <span className="sr-only">Faire parler Jaay : </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/accueil/jaay.webp" srcSet="/accueil/jaay-s.webp 480w, /accueil/jaay.webp 900w" sizes="(max-width: 767px) 62vw, 34vw" alt="Jaay, la mascotte d'ESP Market, te montre du doigt" width={900} height={1244} fetchPriority={first ? "high" : "low"} draggable={false} />
      </button>
      {say > 0 && (
        <span key={say} className="scene-say display" aria-live="polite">
          {SAYS[(say - 1) % SAYS.length]}
        </span>
      )}

      <div key={`bras-${say}`} className="contents" data-again={say > 0 || undefined}>
        {ARMS.map((a, i) => (
          <Link key={a.id} href={`/recherche?cat=${a.cat}`} tabIndex={-1} aria-hidden="true" className={`arm arm-${a.side} arm-${a.id}`} style={{ "--i": i } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/accueil/${a.id}.webp`} srcSet={`/accueil/${a.id}-s.webp 340w, /accueil/${a.id}.webp ${a.w}w`} sizes="(max-width: 767px) 40vw, 30vw" alt="" width={a.w} height={a.h} draggable={false} />
          </Link>
        ))}
      </div>

      <Go live={live} />
    </div>
  );
}
