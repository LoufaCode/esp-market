"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { isNoel } from "@/lib/saison";
import type { CategoryId, Product } from "@/lib/types";
import { Jaay } from "./Jaay";
import { NoelSign } from "./Noel";
import { WhatsAppIcon } from "./icons";

/** Le bouton parle de ce qui compte à cette heure-ci. */
function moment(hour: number): { cat: CategoryId; button: string } {
  if (hour >= 5 && hour < 10) return { cat: "boissons", button: "Un café avant le cours ?" };
  if (hour >= 10 && hour < 15) return { cat: "manger", button: "On mange quoi ce midi ?" };
  if (hour >= 15 && hour < 19) return { cat: "manger", button: "Une petite faim ?" };
  return { cat: "manger", button: "On mange quoi ce soir ?" };
}

/** Ce que Jaay répond quand on le touche. */
const SAYS = ["Ñoo ci bon.", "Tu cherches quoi ?", "Hé, ça chatouille !", "Touche pas à ma poche.", "Bon… tu commandes ?"];

const EVERY = 7000;
const REDUCE = "(prefers-reduced-motion: reduce)";
const noMotion = () => matchMedia(REDUCE).matches;
const onMotion = (cb: () => void) => {
  const m = matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Le haut de l'accueil : la grande photo d'abord, puis le groupe et la vente. Avance seul, s'arrête dès qu'on y touche. */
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
  const slides = [
    { id: "photo", label: "ESP Market", el: <Photo live={live} /> },
    { id: "groupe", label: "Le groupe WhatsApp", el: <Group pose={poses} /> },
    ...(s.shop ? [] : [{ id: "vendre", label: "Vendre", el: <Sell pose={poses} /> }]),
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
          <div key={x.id} role="group" aria-roledescription="diapo" aria-label={`${i + 1} sur ${count} : ${x.label}`} inert={i !== at}>
            {x.el}
          </div>
        ))}
      </div>
      <div className="hero-nav" data-dark={at > 0 || undefined}>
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
      {pose && <Jaay pose="telephone" className="hero-pose" sizes="(max-width: 767px) 50vw, 32vw" />}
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
      {pose && <Jaay pose="danse" className="hero-pose" sizes="(max-width: 767px) 50vw, 32vw" />}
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

/** La grande photo : Jaay relie une vendeuse et un acheteur, sur le campus. */
function Photo({ live }: { live: Product[] }) {
  const s = useStore();
  const [say, setSay] = useState(0);
  const now = moment(new Date(s.at).getUTCHours());
  // Rien à vendre dans le rayon du moment : on ne promet pas, on montre ce qu'il y a.
  const food = live.some((p) => p.category === now.cat);
  const noel = isNoel(s.at); // bonnets rouges pour tout le monde, jusqu'à la fin des fêtes
  const empty = s.ready && !live.length;

  return (
    <div className="hero">
      <div className="hero-scene">
        {(["day", "night"] as const).map((x) => {
          const f = `/marque/accueil${noel ? "-noel" : ""}${x === "night" ? "-nuit" : ""}`;
          return (
            // En différé, le navigateur ne télécharge que la photo visible (nuit.css).
            <picture key={x}>
              <source media="(max-width: 767px)" srcSet={`${f}-tel.webp`} width={900} height={1404} />
              <img src={`${f}.webp`} srcSet={`${f}-m.webp 1440w, ${f}.webp 2200w`} sizes="100vw" alt="Sur le terrain de basket de l'ESP, Jaay le kangourou donne la main à une vendeuse et à un acheteur" width={2200} height={1116} loading="lazy" fetchPriority="high" className={`${x} h-full w-full object-cover`} />
            </picture>
          );
        })}
        <button className="hero-jaay" onClick={() => setSay((n) => n + 1)}>
          <span className="sr-only">Faire parler Jaay : </span>
          <span key={say} className="hero-say display" aria-live="polite" style={{ "--wait": say ? "0s" : "1.2s" } as React.CSSProperties}>
            {SAYS[say % SAYS.length]}
          </span>
        </button>
      </div>
      <div className="hero-text">
        {noel && <NoelSign />}
        <h1 className="display">
          {["Tu cherches ?", "Quelqu'un", "le vend."].map((line, i) => (
            <span key={line} className="hero-line" style={{ "--i": i } as React.CSSProperties}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        <div className="hero-more">
          <p>Commande ici, on te le remet à l&apos;ESP.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={empty ? "/vendeur" : food ? `/recherche?cat=${now.cat}` : "/recherche"} className="btn btn-madd btn-big group">
              {empty ? "Ouvrir ma boutique" : food ? now.button : "Voir ce qui se vend"}
              <ArrowRight size={20} className="transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
            <Link href={empty ? "/aide" : "/vendeur"} className="hero-second btn btn-white btn-big">
              {empty ? "Comment ça marche" : "Vendre"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
