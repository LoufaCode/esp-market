"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/** La vidéo de présentation (3,8 Mo). Rien ne se charge avant le clic, à part l'image. */
export function Film({ title = "ESP Market, c'est quoi ?" }: { title?: string }) {
  const [on, setOn] = useState(false);
  return (
    <section className="mt-14 overflow-hidden rounded-[18px] bg-navy text-white">
      <div className="grid items-center gap-8 px-6 py-9 sm:px-12 sm:py-12 md:grid-cols-[1.15fr_1fr]">
        <div>
          <h2 className="display text-4xl sm:text-6xl">{title}</h2>
          <p className="mt-4 max-w-sm text-lg text-white/80">Jaay t&apos;explique en 39 secondes. Il a ramené une mallette.</p>
          {!on && (
            <button onClick={() => setOn(true)} className="btn btn-madd mt-6 max-md:hidden">
              <Play size={18} className="fill-current" aria-hidden="true" />
              Voir la vidéo
            </button>
          )}
        </div>
        <div className="mx-auto aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-[22px] bg-black">
          {on ? (
            <video src="/video/presentation.mp4" poster="/video/presentation.webp" controls autoPlay playsInline className="h-full w-full object-cover">
              <track kind="captions" src="/video/presentation.vtt" srcLang="fr" label="Français" />
            </video>
          ) : (
            <button onClick={() => setOn(true)} aria-label="Lire la vidéo de présentation" className="group relative block h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/video/presentation.webp" alt="Jaay, lunettes noires et oreillette, pose une mallette devant un étudiant" width={608} height={1080} loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute inset-0 grid place-items-center">
                <span className="ping grid h-20 w-20 place-items-center rounded-full bg-madd text-navy transition-transform group-hover:scale-110">
                  <Play size={34} className="ml-1 fill-current" aria-hidden="true" />
                </span>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
