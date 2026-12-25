"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { isNoel } from "@/lib/saison";
import { useStore } from "@/lib/store";
import { Jaay, type JaayPose } from "./Jaay";

/** Ce que Jaay lâche pendant le film : à partir de quelle seconde, avec quelle tête. */
const LINES: [number, JaayPose, string][] = [
  [0, "cherche", "Regarde-le. Il demande à tout le monde, sauf à moi."],
  [7, "cherche", "Elle est juste derrière toi, mon grand."],
  [10.2, "cafe", "Chut. C'est mon passage."],
  [18.2, "telephone", "Tu vois ? C'était pas compliqué."],
  [26.3, "sac", "Lui, il mange. Et toi ?"],
  [30.2, "cafe", "Zéro franc. Tu attends quoi ?"],
  [34.4, "bravo", "Ñoo ci bon."],
];

type State = "wait" | "play" | "pause" | "end";

/** La vidéo de présentation (3,8 Mo), dans un cadre d'ampoules, et Jaay qui la commente. Rien ne se charge avant le clic. */
export function Film({ title = "ESP Market, c'est quoi ?" }: { title?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<State>("wait");
  const [line, setLine] = useState(0);
  const noel = isNoel(useStore().at);

  let [, pose, says] = LINES[line];
  if (state === "wait") [pose, says] = ["cafe", "39 secondes. T'as mis plus de temps à chercher un chargeur."];
  if (state === "pause") [pose, says] = ["cafe", "Je t'ai pas dit d'arrêter."];
  if (state === "end") [pose, says] = ["sac", "Bon. Tu achètes quoi ?"];
  if (noel && pose === "cafe") pose = "cafe-noel";

  return (
    <section className="film mt-14 rounded-[18px] bg-navy text-white" data-state={state}>
      <div className="film-grid">
        <h2 className="film-title display">{title}</h2>
        <div className="film-frame">
          <svg viewBox="0 0 320 544" aria-hidden="true" className="film-bulbs">
            {[0, 1].map((n) => (
              <rect key={n} x="8" y="8" width="304" height="528" rx="20" pathLength={76} strokeDasharray="0 2" strokeDashoffset={n} />
            ))}
          </svg>
          <div className="film-screen">
            {state === "wait" ? (
              <button onClick={() => setState("play")} aria-label="Lire la vidéo de présentation" className="group relative block h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/video/presentation.webp" srcSet="/video/presentation-s.webp 400w, /video/presentation.webp 608w" sizes="(max-width: 863px) 275px, 400px" alt="Jaay, lunettes noires et oreillette, pose une mallette devant un étudiant" width={608} height={1080} loading="lazy" />
                <span className="absolute inset-0 grid place-items-center">
                  <span className="ping grid h-20 w-20 place-items-center rounded-full bg-madd text-[#0f1a3c] transition-transform group-hover:scale-110 lg:h-24 lg:w-24">
                    <Play size={38} className="ml-1 fill-current" aria-hidden="true" />
                  </span>
                </span>
              </button>
            ) : (
              <video
                ref={video}
                src="/video/presentation.mp4"
                poster="/video/presentation.webp"
                controls
                autoPlay
                playsInline
                onPlay={() => setState("play")}
                onPause={(e) => !e.currentTarget.ended && !e.currentTarget.seeking && setState("pause")}
                onEnded={() => setState("end")}
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime;
                  setLine(Math.max(0, LINES.findLastIndex(([at]) => t >= at)));
                }}
              >
                <track kind="captions" src="/video/presentation.vtt" srcLang="fr" label="Français" />
              </video>
            )}
          </div>
        </div>
        <div className="film-jaay">
          <div key={says} className="film-says">
            <p>{says}</p>
            {state === "end" && (
              <Link href="/recherche" className="btn btn-madd mt-3">
                Voir ce qui est en vente
              </Link>
            )}
          </div>
          <Jaay key={pose} pose={pose} className="film-pose" sizes="(max-width: 863px) 116px, 290px" />
        </div>
      </div>
    </section>
  );
}
