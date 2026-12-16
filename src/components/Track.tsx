"use client";

import { useEffect } from "react";

function send(product: string, kind: "view" | "contact") {
  const body = JSON.stringify({ product, kind });
  if (navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }))) return;
  fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
}

/** Compte une vue (dédupliquée côté serveur, une par visiteur et par jour). */
export function TrackView({ product }: { product: string }) {
  useEffect(() => {
    send(product, "view");
  }, [product]);
  return null;
}

/** Lien WhatsApp : compte un contact (pas une vente), puis ouvre la conversation. */
export function ContactLink({ product, href, className, children }: { product: string; href: string; className?: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" onClick={() => send(product, "contact")} className={className}>
      {children}
    </a>
  );
}
