"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FolderOpen, X } from "lucide-react";
import { rpc } from "@/lib/backend";

/*
 * Sur Android, la galerie est une autre appli : le téléphone peut fermer la page pendant qu'on choisit,
 * et la photo se perd sans aucune erreur. On note donc l'ouverture : si la photo n'arrive pas,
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
      if (!/Android/.test(navigator.userAgent)) return;
      tell("revenu sans photo");
      setHelp(true);
    };
    el?.addEventListener("cancel", cancel);
    return () => el?.removeEventListener("cancel", cancel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = () => writeMark({ name, at: Date.now(), draft });
  const take = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const files = Array.from(el.files ?? []);
    writeMark(null);
    if (!files.length) {
      tell("choix vide");
      setHelp(true);
      return;
    }
    setHelp(false);
    await onFiles(files);
    el.value = "";
  };

  return (
    <>
      <input ref={input} type="file" accept="image/*" aria-label={label} multiple={multiple} onClick={open} onChange={take} className="absolute inset-0 h-full w-full cursor-pointer text-[0] opacity-0" />
      {help &&
        createPortal(
          <div role="dialog" aria-label="Ta photo n'est pas arrivée" className="fixed inset-x-3 bottom-20 z-[70] mx-auto max-w-md rounded-2xl border border-line bg-paper p-4 text-ink shadow-xl sm:bottom-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-lg font-bold">Ta photo n&apos;est pas arrivée ?</p>
              <button type="button" aria-label="Fermer" onClick={() => setHelp(false)} className="-mr-1 -mt-1 p-1">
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
