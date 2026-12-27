"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { UserError } from "@/lib/backend";
import { listenPush, PUSH_KEY, pushState, ring, turnOff, turnOn, type PushState } from "@/lib/push";
import { toast } from "@/lib/store";

let stop: (() => void) | undefined;
const listenOnce = () => {
  stop?.();
  stop = listenPush();
};
export function PushSound() {
  useEffect(() => {
    listenOnce();
    return () => stop?.();
  }, []);
  return null;
}

/** « Me prévenir sur ce téléphone ». Rien ne s'affiche si le site ou l'appareil ne sait pas faire, ou si c'est déjà fait. */
export function PushButton({ className = "", always = false }: { className?: string; always?: boolean }) {
  const [st, setSt] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void pushState().then(setSt);
  }, []);
  if (!PUSH_KEY || !st || st === "impossible" || (st === "on" && !always)) return null;
  if (st === "refused") return always ? <p className={`text-sm text-ink-soft ${className}`}>Les notifications sont bloquées pour ce site. Tu peux les autoriser dans les réglages de ton navigateur.</p> : null;
  if (st === "install")
    return (
      <p className={`rounded-[14px] bg-page p-3.5 text-sm ${className}`}>
        <b>Sur iPhone :</b> touche « Partager », puis « Sur l&apos;écran d&apos;accueil ». Ouvre ESP Market depuis cette icône pour recevoir les notifications.
      </p>
    );
  const go = async () => {
    setBusy(true);
    try {
      if (st === "on") await turnOff();
      else await turnOn();
    } catch (e) {
      toast(e instanceof UserError ? e.message : "Ça n'a pas marché. Réessaie.", true);
    }
    const next = await pushState();
    if (st === "off" && next === "on") {
      listenOnce();
      void ring();
      toast("C'est bon, tu seras prévenu ici.");
    }
    setSt(next);
    setBusy(false);
  };
  return (
    <button type="button" className={`btn btn-ghost ${className}`} onClick={go} disabled={busy}>
      <Bell size={18} />
      {st === "on" ? "Couper les notifications ici" : "Me prévenir sur cet appareil"}
    </button>
  );
}
