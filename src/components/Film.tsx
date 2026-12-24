"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";

/** Les moments du film : on touche, la vidéo part de là. Le troisième est le lecteur lui-même. */
const MOMENTS = [
  { id: "cherche", at: 0, label: "Il cherche", alt: "Un étudiant cherche sur son téléphone" },
  { id: "vendeuse", at: 7, label: "Elle le vend", alt: "Une vendeuse sert du riz, il passe derrière sans la voir" },
  { id: "", at: 10.2, label: "La mallette", alt: "" },
  { id: "commande", at: 22.8, label: "Il commande", alt: "Le plat s'affiche sur ESP Market" },
  { id: "remise", at: 26.3, label: "Elle lui remet", alt: "La vendeuse lui remet son plat" },
];

/** La vidéo de présentation (3,8 Mo), au milieu de ses propres images. Rien ne se charge avant le clic, à part les images. */
export function Film({ title = "ESP Market, c'est quoi ?" }: { title?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [from, setFrom] = useState<number | null>(null);
  const [now, setNow] = useState(-1);
  const play = (at: number) => {
    const el = video.current;
    if (!el) return setFrom(at);
    el.currentTime = at;
    void el.play();
  };
  return (
    <section className="film mt-14 overflow-hidden rounded-[18px] bg-navy text-white">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-5 pt-8 sm:px-10 sm:pt-11">
        <h2 className="display text-4xl sm:text-6xl xl:text-7xl">{title}</h2>
        <p className="max-w-xs text-lg text-white/80">Jaay t&apos;explique en 39 secondes. Il a ramené une mallette.</p>
      </div>
      <div className="film-strip">
        {MOMENTS.map((m, i) =>
          m.id ? (
            <button key={m.at} onClick={() => play(m.at)} data-on={now === i || undefined} className="film-moment group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/video/moment-${m.id}.webp`} alt={m.alt} width={540} height={960} loading="lazy" />
              <span className="film-label">
                <Play size={15} className="shrink-0 fill-current" aria-hidden="true" />
                {m.label}
              </span>
            </button>
          ) : (
            <div key={m.at} className="film-player">
              {from !== null ? (
                <video
                  ref={video}
                  src="/video/presentation.mp4"
                  poster="/video/presentation.webp"
                  controls
                  autoPlay
                  playsInline
                  onLoadedMetadata={(e) => {
                    e.currentTarget.currentTime = from;
                    e.currentTarget.play().catch(() => {}); // refusé par le navigateur : les commandes restent là
                  }}
                  onTimeUpdate={(e) => {
                    const t = e.currentTarget.currentTime + 0.1;
                    setNow(MOMENTS.findLastIndex((x) => t >= x.at));
                  }}
                >
                  <track kind="captions" src="/video/presentation.vtt" srcLang="fr" label="Français" />
                </video>
              ) : (
                <button onClick={() => play(0)} aria-label="Lire la vidéo de présentation" className="group relative block h-full w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/video/presentation.webp" alt="Jaay, lunettes noires et oreillette, pose une mallette devant un étudiant" width={608} height={1080} loading="lazy" />
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="ping grid h-20 w-20 place-items-center rounded-full bg-madd text-[#0f1a3c] transition-transform group-hover:scale-110 lg:h-24 lg:w-24">
                      <Play size={38} className="ml-1 fill-current" aria-hidden="true" />
                    </span>
                  </span>
                </button>
              )}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
