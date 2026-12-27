"use client";

import { rpc } from "./backend";

/** Clé publique des notifications. Sans elle, le bouton ne s'affiche pas. */
export const PUSH_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
export type PushState = "impossible" | "install" | "refused" | "off" | "on";

const known = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function pushState(): Promise<PushState> {
  if (!PUSH_KEY) return "impossible";
  // iPhone : seulement si le site est sur l'écran d'accueil.
  if (!known()) return /iPhone|iPad/.test(navigator.userAgent) ? "install" : "impossible";
  if (Notification.permission === "denied") return "refused";
  const sub = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
  return sub ? "on" : "off";
}

const bytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function turnOn() {
  if ((await Notification.requestPermission()) !== "granted") return;
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUSH_KEY!) });
  const { endpoint, keys } = sub.toJSON();
  try {
    await rpc("save_push", { p_endpoint: endpoint, p_p256dh: keys!.p256dh, p_auth: keys!.auth });
  } catch (e) {
    await sub.unsubscribe();
    throw e;
  }
}

let bell: HTMLAudioElement | undefined;
/** Le son d'ESP Market. Faux si le navigateur refuse, par exemple si la page n'a pas encore été touchée. */
export async function ring() {
  try {
    bell ??= new Audio("/son/notification.mp3");
    bell.currentTime = 0;
    await bell.play();
    return true;
  } catch {
    return false;
  }
}

/** Une notification arrive pendant que le site est ouvert : c'est la page qui joue le son. */
export function listenPush() {
  // L'iPhone ajoute toujours son propre son : on ne joue pas le nôtre par-dessus.
  if (!known() || Notification.permission !== "granted" || /iPhone|iPad/.test(navigator.userAgent)) return () => {};
  bell ??= Object.assign(new Audio("/son/notification.mp3"), { preload: "auto" });
  const on = (e: MessageEvent) => {
    if (e.data === "son") void ring().then((ok) => e.ports[0]?.postMessage(ok));
  };
  navigator.serviceWorker.addEventListener("message", on);
  return () => navigator.serviceWorker.removeEventListener("message", on);
}

/** Aussi à la déconnexion : le téléphone prêté ne reçoit plus les messages du compte. */
export async function turnOff() {
  if (!PUSH_KEY || !known()) return;
  const sub = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
  if (!sub) return;
  await sub.unsubscribe();
  await rpc("forget_push", { p_endpoint: sub.endpoint }).catch(() => {});
}
