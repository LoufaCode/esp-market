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
          <Link href="/aide" className="more mt-6 inline-block">
            Comment ça marche, en détail
          </Link>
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
