"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/* ---------- Comment ça marche : une conversation qui se joue dans un téléphone ---------- */

const CHAT: { me?: boolean; text: string }[] = [
  { me: true, text: "Salut, il t'en reste deux ?" },
  { text: "Oui ! Je suis au bloc pédagogique jusqu'à 17 h." },
  { me: true, text: "Je passe à 16 h." },
  { text: "Ça marche, je te les garde." },
];
const STEPS = [
  ["Tu trouves", "Prix, photos et stock sont déjà là. Pas besoin de demander « prix svp »."],
  ["Tu poses ta question", "Tu écris au vendeur sur le site, et tu vois quand il a lu."],
  ["Tu paies quand tu l'as", "Vous vous retrouvez à l'ESP. Tu regardes, puis tu paies."],
];

export function HowItWorks() {
  const box = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={box} data-on={on || undefined} className="how mt-14 overflow-hidden rounded-[18px] tone-yellow">
      <div className="grid items-end gap-8 px-6 pt-9 sm:px-12 sm:pt-14 md:grid-cols-[1.15fr_1fr]">
        <div className="self-center md:pb-14">
          <h2 className="display text-4xl sm:text-6xl xl:text-7xl">Du groupe WhatsApp à ta main</h2>
          <ol className="mt-7 space-y-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="display grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-xl text-white">{i + 1}</span>
                <span>
                  <span className="block text-lg font-bold leading-tight sm:text-xl xl:text-2xl">{t}</span>
                  <span className="mt-1 block max-w-sm xl:max-w-lg xl:text-lg">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="phone mx-auto" role="img" aria-label="Exemple de conversation entre un acheteur et un vendeur sur ESP Market">
          <div className="flex items-center gap-3 border-b border-line px-4 pb-3 pt-9">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/rayons/manger.webp" alt="" width={44} height={44} loading="lazy" className="h-11 w-11 rounded-full object-cover" />
            <span className="leading-tight">
              <span className="block font-bold">Le vendeur</span>
              <span className="text-[13px] text-ink-soft">Exemple de discussion</span>
            </span>
          </div>
          <div className="flex min-h-[285px] flex-col gap-2.5 bg-page p-4 text-[15px]">
            {CHAT.map((m, i) => (
              <p key={i} className={`chat max-w-[82%] rounded-2xl px-3.5 py-2 ${m.me ? "self-end rounded-br-md bg-navy text-white" : "self-start rounded-bl-md bg-paper text-ink"}`} style={{ "--i": i } as React.CSSProperties}>
                {m.text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- La remise en main propre : Jaay tend le sac ---------- */

export function Handover() {
  return (
    <section className="rise relative mt-14 overflow-hidden rounded-[18px] tone-peach lg:min-h-[36rem]">
      <div className="p-6 pb-0 sm:p-12 sm:pb-0 lg:w-[46%] lg:pb-12 lg:pt-24">
        <h2 className="display text-[2.75rem] sm:text-7xl">Jaay ak jënd ci ESP !</h2>
        <p className="mt-4 max-w-sm text-lg">Ce que tu cherches est peut-être dans la salle d&apos;à côté.</p>
        <Link href="/aide" className="btn btn-navy mt-6">
          Comment ça marche
        </Link>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marque/remise.webp" srcSet="/marque/remise-m.webp 800w, /marque/remise.webp 1160w" sizes="(max-width: 1023px) min(100vw, 36rem), 46rem" alt="Jaay tend à un étudiant un sac orange : « Je l'ai pris sur ESP Market »" width={1160} height={905} loading="lazy" className="from-side ml-auto mt-5 w-full max-w-xl lg:absolute lg:bottom-[-2rem] lg:right-0 lg:mt-0 lg:h-[36rem] lg:w-auto lg:max-w-none xl:right-[5%]" />
    </section>
  );
}

/* ---------- La marque à l'ESP : des maquettes, et on le dit ---------- */

const GOODS = [
  { id: "sacs", w: 1000, h: 1000, alt: "Deux sacs en papier ESP Market, un orange avec le sourire du logo et un en kraft", cls: "col-span-2 aspect-[3/2] [&_img]:object-[50%_60%] md:row-span-2 md:aspect-auto" },
  { id: "tote", w: 800, h: 635, alt: "Un tote bag « Je l'ai pris sur ESP Market »", cls: "aspect-square" },
  { id: "badges", w: 900, h: 900, alt: "Six badges à épingle ESP Market accrochés sur un sac à dos", cls: "aspect-square" },
  { id: "bouteille", w: 800, h: 727, alt: "Une bouteille avec l'étiquette ESP Market", cls: "aspect-square" },
  { id: "autocollants-2", w: 900, h: 900, alt: "Une planche d'autocollants ESP Market", cls: "aspect-square" },
];

export function Goods() {
  return (
    <section className="mt-14">
      <h2 className="display text-3xl sm:text-5xl">Bientôt dans tes mains ?</h2>
      <p className="mt-2 max-w-xl text-ink-soft">Des sacs, des badges, des autocollants : voilà ce qu&apos;on imagine pour l&apos;ESP. Ce sont des maquettes, rien n&apos;est encore imprimé.</p>
      <div className="rise-row mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {GOODS.map((g) => (
          <div key={g.id} className={`goods overflow-hidden rounded-[18px] ${g.cls}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/marque/${g.id}.webp`} alt={g.alt} width={g.w} height={g.h} loading="lazy" className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
      <Link href="/avis" className="more mt-4 inline-block">
        Lequel tu voudrais en premier ?
      </Link>
    </section>
  );
}
