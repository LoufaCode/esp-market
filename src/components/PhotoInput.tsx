"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FolderOpen, Loader2, X } from "lucide-react";
import { rpc } from "@/lib/backend";

/*
 * Sur Android, la galerie est une autre appli : la photo choisie se perd parfois sans aucune erreur
 * (Chrome ne prévient pas la page, ou le téléphone la ferme). On note donc l'ouverture : si rien n'arrive,
 * on le dit, on propose un autre chemin, et on rend ce qui était déjà écrit.
 */
const KEY = "esp-market:photo";
type Mark = { name: string; at: number; draft?: unknown };

function readMark(name: string): Mark | null {
  try {
    const m = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Mark | null;
    return m?.name === name && Date.now() - m.at < 15 * 60_000 ? m : null;
  } catch {
    return null;
  }
}
const writeMark = (m: Mark | null) => {
  try {
    if (m) sessionStorage.setItem(KEY, JSON.stringify(m));
    else sessionStorage.removeItem(KEY);
  } catch {
    // navigation privée : tant pis pour le filet
  }
};

/** Ce qui était écrit quand la page s'est fermée pendant le choix d'une photo. */
export const lostDraft = <T,>(name: string) => (readMark(name)?.draft ?? null) as T | null;
export const wasPicking = (name: string) => !!readMark(name);

/** Le champ photo : à poser dans un `label` en `relative`, qu'il recouvre en entier. */
export function PhotoInput({ name, label, multiple, draft, onFiles }: { name: string; label: string; multiple?: boolean; draft?: unknown; onFiles: (files: File[]) => unknown }) {
  const input = useRef<HTMLInputElement>(null);
  const [lost] = useState(() => readMark(name));
  const [help, setHelp] = useState(!!lost);
  const [busy, setBusy] = useState(false);
  /** Le champ ouvert en ce moment, tant qu'il n'a pas répondu. */
  const waiting = useRef<HTMLInputElement | null>(null);
  const last = useRef(onFiles);
  useEffect(() => {
    last.current = onFiles;
  });

  const tell = (step: string) => void rpc("photo_trouble", { p_step: step, p_type: name, p_size: 0, p_info: navigator.userAgent }).catch(() => {});

  useEffect(() => {
    if (!lost || !readMark(name)) return;
    writeMark(null);
    tell(performance.timeOrigin > lost.at ? "page relancee" : "champ recree");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = input.current;
    const cancel = () => {
      writeMark(null);
      waiting.current = null;
      if (!/Android/.test(navigator.userAgent)) return;
      tell("revenu sans photo");
      setHelp(true);
    };
    el?.addEventListener("cancel", cancel);
    return () => el?.removeEventListener("cancel", cancel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const receive = async (el: HTMLInputElement) => {
    waiting.current = null;
    writeMark(null);
    const files = Array.from(el.files ?? []);
    if (!files.length) {
      tell("choix vide");
      setHelp(true);
      return;
    }
    setHelp(false);
    setBusy(true);
    try {
      await last.current(files);
    } finally {
      setBusy(false);
      el.value = "";
    }
  };

  // Sur certains Android, on revient de la galerie sans que Chrome prévienne la page : on va voir nous-mêmes.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const back = () => {
      if (!waiting.current || document.visibilityState !== "visible") return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const el = waiting.current;
        if (!el || !document.hasFocus()) return;
        tell(el.files?.length ? "photo la mais pas annoncee" : "retour sans rien");
        void receive(el);
      }, 2500);
    };
    const events = ["focus", "pageshow", "pointerdown"] as const;
    events.forEach((n) => addEventListener(n, back));
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      events.forEach((n) => removeEventListener(n, back));
      document.removeEventListener("visibilitychange", back);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = (e: React.MouseEvent<HTMLInputElement>) => {
    writeMark({ name, at: Date.now(), draft });
    waiting.current = /Android/.test(navigator.userAgent) ? e.currentTarget : null;
  };
  const take = (e: React.ChangeEvent<HTMLInputElement>) => void receive(e.currentTarget);

  return (
    <>
      <input ref={input} type="file" accept="image/*" aria-label={label} multiple={multiple} onClick={open} onChange={take} className="absolute inset-0 h-full w-full cursor-pointer text-[0] opacity-0" />
      {busy && (
        <span role="status" className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-paper/85 text-sm font-semibold text-ink">
          <Loader2 size={24} className="animate-spin" aria-label="Chargement de la photo" />
        </span>
      )}
      {help &&
        createPortal(
          <div role="dialog" aria-label="Ta photo n'est pas arrivée" className="fixed inset-x-3 bottom-20 z-[70] mx-auto max-w-md rounded-2xl border border-line bg-paper p-4 text-ink shadow-xl sm:bottom-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-lg font-bold">Ta photo n&apos;est pas arrivée ?</p>
              <button type="button" aria-label="Fermer" onClick={() => setHelp(false)} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center">
                <X size={20} />
              </button>
            </div>
            <p className="mt-1 text-[15px] text-ink-soft">Passe par tes fichiers : ouvre « Images » ou « Téléchargements », puis touche ta photo.</p>
            <label className="btn btn-madd relative mt-3 w-full cursor-pointer focus-within:outline-2">
              <FolderOpen size={18} /> Choisir dans mes fichiers
              <input type="file" aria-label="Choisir dans mes fichiers" multiple={multiple} onClick={open} onChange={take} className="absolute inset-0 h-full w-full cursor-pointer text-[0] opacity-0" />
            </label>
            <a href="/whatsapp" target="_blank" className="mt-3 block text-center text-sm underline underline-offset-2">
              Toujours bloqué ? Écris à l&apos;équipe sur WhatsApp
            </a>
          </div>,
          document.body,
        )}
    </>
  );
}
