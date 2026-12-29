"use client";

import { useRef, useState } from "react";
import { imageUrl } from "@/lib/backend";
import { cover, COVER_RATIO, TALL, TALL_WIDTH } from "@/lib/image";
import { toast } from "@/lib/store";
import { Modal } from "./Modal";
import { ProductImage } from "./ProductCard";

/**
 * La bannière d'une boutique : l'image entière, et le vide rempli par la même image floutée.
 * Une photo en hauteur ferait une bande trop fine : on l'élargit, en gardant son milieu.
 */
export function Cover({ src, eager }: { src: string; eager?: boolean }) {
  const [tall, setTall] = useState<string | null>(null);
  const look = (el: HTMLImageElement | null) => {
    if (el?.naturalWidth && el.naturalWidth < el.naturalHeight * TALL && tall !== src) setTall(src);
  };
  return (
    <span className={`cover relative block h-full w-full overflow-hidden ${tall === src ? "cover-haute" : ""}`}>
      <ProductImage src={src} className="cover-fond" eager={eager} big />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={look} src={imageUrl(src)} alt="" loading={eager ? "eager" : "lazy"} onLoad={(e) => look(e.currentTarget)} onError={(e) => (e.currentTarget.hidden = true)} className="cover-photo" />
    </span>
  );
}

/** Cadrer sa bannière avant de l'envoyer : on glisse, on zoome, et on voit le vrai résultat. */
export function CoverEditor({ photo, close, onDone }: { photo: { url: string; width: number; height: number }; close: () => void; onDone: (b: Blob) => unknown }) {
  const r = photo.width / photo.height;
  // Taille de l'image dans le cadre (cadre = 1 × 1) quand on la voit en entier.
  const base = r > COVER_RATIO ? { w: 1, h: COVER_RATIO / r } : { w: r / COVER_RATIO, h: 1 };
  const full = Math.max(1 / base.w, 1 / base.h);
  // Une photo presque à la bonne forme remplit le cadre, un logo reste entier, une photo en hauteur est élargie.
  const [zoom, setZoom] = useState(full < 1.35 ? full : r < TALL ? TALL_WIDTH / base.w : 1);
  const [at, setAt] = useState({ x: 0.5, y: 0.5 });
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const w = base.w * zoom;
  const h = base.h * zoom;
  const left = (1 - w) * at.x;
  const top = (1 - h) * at.y;
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  // at va de 0 à 1 : la place du bord, que l'image dépasse du cadre ou qu'elle soit plus petite.
  const move = (dx: number, dy: number) => setAt((p) => ({ x: Math.abs(1 - w) < 0.001 ? p.x : clamp(p.x + dx / (1 - w)), y: Math.abs(1 - h) < 0.001 ? p.y : clamp(p.y + dy / (1 - h)) }));

  const done = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const b = await cover(photo.url, { left, top, w, h });
      close();
      await onDone(b);
    } catch {
      setBusy(false);
      toast("Ta bannière n'a pas pu être préparée. Réessaie.", true);
    }
  };

  return (
    <Modal
      title="Place ta bannière"
      close={close}
      foot={
        <button type="button" className="btn btn-madd w-full" disabled={busy} onClick={() => void done()}>
          {busy ? "Un instant…" : "Utiliser cette bannière"}
        </button>
      }
    >
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label="Bannière : glisse l'image, ou utilise les flèches du clavier"
        className="relative w-full cursor-grab touch-none select-none overflow-hidden rounded-[14px] bg-page active:cursor-grabbing"
        style={{ aspectRatio: COVER_RATIO }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const b = box.current?.getBoundingClientRect();
          if (!from.current || !b) return;
          move((e.clientX - from.current.x) / b.width, (e.clientY - from.current.y) / b.height);
          from.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => (from.current = null)}
        onPointerCancel={() => (from.current = null)}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!d) return;
          e.preventDefault();
          move(d[0] * 0.03, d[1] * 0.03);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="" className="cover-flou" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="" draggable={false} className="absolute max-w-none" style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }} />
      </div>
      <p className="mt-3 text-[15px]">Glisse l&apos;image pour la placer.</p>
      <label className="mt-4 block font-semibold">
        Taille
        <input type="range" className="mt-2 block h-11 w-full accent-madd" min={1} max={Math.max(3, full * 1.5)} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
      </label>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => (setZoom(1), setAt({ x: 0.5, y: 0.5 }))}>
          Image entière
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => (setZoom(full), setAt({ x: 0.5, y: 0.5 }))}>
          Remplir
        </button>
      </div>
    </Modal>
  );
}
