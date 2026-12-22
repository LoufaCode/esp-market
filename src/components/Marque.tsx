"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Share2 } from "lucide-react";
import { Carousel } from "./Carousel";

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
  ["Tu paies quand tu l'as", "Vous vous retrouvez sur le campus. Tu regardes, puis tu paies."],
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
    <section ref={box} data-on={on || undefined} className="how mt-14 overflow-hidden rounded-[18px] bg-[#ffc21a] text-navy">
      <div className="grid items-end gap-8 px-6 pt-9 sm:px-12 sm:pt-14 md:grid-cols-[1.15fr_1fr]">
        <div className="self-center md:pb-14">
          <h2 className="display text-4xl sm:text-6xl">Du groupe WhatsApp à ta main</h2>
          <ol className="mt-7 space-y-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="display grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-xl text-white">{i + 1}</span>
                <span>
                  <span className="block text-lg font-bold leading-tight sm:text-xl">{t}</span>
                  <span className="mt-1 block max-w-sm">{d}</span>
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
              <p key={i} className={`chat max-w-[82%] rounded-2xl px-3.5 py-2 ${m.me ? "self-end rounded-br-md bg-navy text-white" : "self-start rounded-bl-md bg-white text-ink"}`} style={{ "--i": i } as React.CSSProperties}>
                {m.text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Les affiches, à envoyer telles quelles dans un groupe ---------- */

const POSTERS = [
  { id: "tu-paies-quand-tu-las", alt: "Affiche : tu paies quand tu l'as, en main propre, sur le campus." },
  { id: "fini-de-remonter", alt: "Affiche : fini de remonter 200 messages. Prix, stock et avis au même endroit." },
  { id: "tu-vends-a-manger", alt: "Affiche : tu vends à manger ? On te cherche." },
  { id: "jaay-ak-jend", alt: "Affiche : Jaay ak jënd ci ESP !" },
  { id: "ouvre-ta-boutique", alt: "Affiche : ouvre ta boutique. 0 F pour ouvrir, 0 F par vente, pendant tout le lancement." },
];

/** Le menu de partage du téléphone quand il accepte les images, sinon l'image s'enregistre. */
async function send(id: string) {
  const name = `esp-market-${id}.jpg`;
  const blob = await (await fetch(`/affiches/${id}.jpg`)).blob();
  const file = new File([blob], name, { type: "image/jpeg" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((e) => {
      if (e.name !== "AbortError") throw e;
    });
    return "";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return "L'affiche est enregistrée. Tu peux la mettre dans ton groupe.";
}

export function Posters() {
  const [note, setNote] = useState("");
  return (
    <section id="affiches" className="mt-14 scroll-mt-32">
      <h2 className="display text-3xl sm:text-5xl">Fais passer le mot</h2>
      <p className="mt-2 text-ink-soft">Choisis une affiche et envoie-la dans ton groupe.</p>
      <Carousel className="-mx-4 mt-5 flex gap-4 px-4 pb-3 sm:-mx-2 sm:gap-5 sm:px-2">
        {POSTERS.map((p) => (
          <figure key={p.id} className="w-[15.5rem] shrink-0 snap-start sm:w-[19rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/affiches/${p.id}.webp`} alt={p.alt} width={640} height={800} loading="lazy" className="lift w-full rounded-[18px]" />
            <button
              className="btn btn-ghost mt-3 w-full"
              aria-label={`Partager. ${p.alt}`}
              onClick={() => send(p.id).then(setNote, () => setNote("L'envoi n'a pas marché. Réessaie."))}
            >
              <Share2 size={18} /> Partager
            </button>
          </figure>
        ))}
      </Carousel>
      <p role="status" className="min-h-5 text-sm font-medium">
        {note}
      </p>
    </section>
  );
}

/* ---------- La marque sur le campus : des maquettes, et on le dit ---------- */

const GOODS = [
  { id: "sacs", w: 1000, h: 1000, alt: "Deux sacs en papier ESP Market, un orange avec le sourire du logo et un en kraft", cls: "col-span-2 aspect-[3/2] [&_img]:object-[50%_60%] md:row-span-2 md:aspect-auto" },
  { id: "tote", w: 800, h: 635, alt: "Un tote bag « Je l'ai pris sur ESP Market »", cls: "aspect-square" },
  { id: "badge", w: 800, h: 715, alt: "Un badge de livreur avec Jaay", cls: "aspect-square" },
  { id: "bouteille", w: 800, h: 727, alt: "Une bouteille avec l'étiquette ESP Market", cls: "aspect-square" },
  { id: "autocollants", w: 900, h: 900, alt: "Une planche d'autocollants ESP Market", cls: "aspect-square" },
];

export function Goods() {
  return (
    <section className="mt-14">
      <h2 className="display text-3xl sm:text-5xl">Bientôt dans tes mains ?</h2>
      <p className="mt-2 max-w-xl text-ink-soft">Des sacs, des badges, des autocollants : voilà ce qu&apos;on imagine pour le campus. Ce sont des maquettes, rien n&apos;est encore imprimé.</p>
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
