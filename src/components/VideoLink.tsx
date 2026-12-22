"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { parseVideo } from "@/lib/video";

/** La vidéo ne se charge qu'au clic : rien à payer en données pour ceux qui ne la regardent pas. */
export function VideoLink({ url, name }: { url?: string | null; name: string }) {
  const [open, setOpen] = useState(false);
  const v = parseVideo(url);
  if (!v) return null;
  return (
    <div className="mt-5">
      {open ? (
        <iframe
          src={v.embed}
          title={`Vidéo : ${name}`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          className={`w-full rounded-[14px] bg-navy ${v.tall ? "mx-auto aspect-[9/16] max-h-[620px] max-w-[350px]" : "aspect-video"}`}
        />
      ) : (
        <button onClick={() => setOpen(true)} className="btn btn-ghost w-full py-3">
          <Play size={18} className="fill-current" aria-hidden="true" />
          Voir la vidéo
        </button>
      )}
      <a href={v.url} target="_blank" rel="noreferrer" className="more mt-2 inline-block">
        Ouvrir sur {v.site}
      </a>
    </div>
  );
}
