"use client";

import { useEffect } from "react";
import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

/** Bandeau hors connexion + enregistrement du service worker (pages déjà vues consultables sans réseau). */
export function Offline() {
  const offline = useOffline();
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-ink px-3 py-2 text-sm text-white">
      <WifiOff size={16} aria-hidden="true" /> Pas de connexion. Tu vois la dernière version enregistrée ; on réessaie dès que le réseau revient.
    </div>
  );
}
