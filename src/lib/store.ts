"use client";

/** État du site côté navigateur : le catalogue public, et « mes » données quand on est connecté. */
import { createContext, useContext, useSyncExternalStore } from "react";
import { MODE, UserError, cleanChatPhotos, hasSession, listen, onAuth, rpc } from "./backend";
import { normalize } from "./catalog";
import type { Catalog, Mine, Product, Thread } from "./types";

export type Toast = { id: number; text: string; bad?: boolean };
export type State = Catalog &
  Omit<Mine, "user"> & {
    user: Mine["user"] | null;
    /** On sait si la personne est connectée. */
    ready: boolean;
    toast: Toast | null;
    /** Produit dont la feuille de commande est ouverte. */
    ordering: Ordering | null;
    /** Derniers produits regardés sur cet appareil. */
    seen: string[];
    threads: Thread[];
    /** La base connaît la messagerie. Sinon les boutons gardent WhatsApp. */
    chat: boolean;
    /** Ce qu'on s'apprête à écrire, préparé depuis un produit ou une commande. */
    draft: Draft | null;
  };
export type Draft = { thread: string; product?: string; text?: string };
export type Ordering = { productId: string; qty?: Record<string, number>; pickup?: string; note?: string; place?: string | null };

const NOBODY = { user: null, follows: [], likes: [], alerts: [], notices: [], orders: [], shop: null, shopProducts: [], shopOrders: [], threads: [] as Thread[] };

/** Dakar est à l'heure UTC toute l'année. */
const clock = (at: number) => new Date(at).toISOString().slice(11, 16);
const withClock = (list: Product[], at: number) => list.map((p) => ({ ...p, expired: !!p.until && p.until <= clock(at) }));

export const initialState = (c: Catalog): State => ({
  ...c,
  products: withClock(c.products, c.at),
  ...NOBODY,
  ready: false,
  toast: null,
  ordering: null,
  seen: [],
  chat: false,
  draft: null,
});

export const InitialState = createContext<State>(initialState({ vendors: [], products: [], wishes: [], at: 0 }));

let state: State | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
function set(patch: Partial<State>) {
  if (!state) return;
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useStore(): State {
  const seed = useContext(InitialState);
  return useSyncExternalStore(
    subscribe,
    () => state ?? seed,
    () => seed,
  );
}

/** Recharge tout. Les appels simultanés se regroupent. */
let running: Promise<void> | null = null;
let again = false;
export function refresh(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      const [c, mine] = await Promise.all([rpc<Omit<Catalog, "at">>("catalog"), MODE === "absent" ? null : loadMine()]);
      const threads = mine && (await rpc<Thread[]>("my_threads").catch(() => null));
      follow(mine?.user.id ?? null);
      const at = Date.now();
      set({
        ...c,
        ...NOBODY,
        ...mine,
        threads: threads ?? [],
        // « reply » vient de la même mise à jour de la base que la messagerie.
        chat: threads !== null ? true : c.vendors.some((v) => "reply" in v),
        at,
        products: withClock(c.products, at),
        shopProducts: withClock(mine?.shopProducts ?? [], at),
        ready: true,
      });
    } while (again);
  })()
    .catch(() => set({ ready: true }))
    .finally(() => {
      running = null;
    });
  return running;
}

/** Un visiteur n'a pas le droit d'appeler my_state : ce refus veut dire « pas connecté ». */
async function loadMine(): Promise<Mine | null> {
  if (!(await hasSession())) {
    // Au retour de la galerie, la session met parfois un instant à revenir : on ne ferme pas la page de la personne pour ça.
    if (!state?.user) return null;
    await new Promise((r) => setTimeout(r, 1500));
    if (!(await hasSession())) return null;
  }
  try {
    return await rpc<Mine | null>("my_state");
  } catch (e) {
    if (/permission denied/.test((e as Error).message)) return null;
    throw e;
  }
}

const messageSubs = new Set<() => void>();
/** Appelé dès qu'un message arrive ou qu'il est lu. */
export function onMessage(cb: () => void) {
  messageSubs.add(cb);
  return () => void messageSubs.delete(cb);
}
let followed: string | null = null;
let unfollow = () => {};
/** Écoute les signaux de la personne connectée, et range ses vieilles photos une fois par visite. */
function follow(user: string | null) {
  if (user === followed) return;
  unfollow();
  followed = user;
  unfollow = user
    ? listen(user, () => {
        void refreshThreads();
        messageSubs.forEach((f) => f());
      })
    : () => {};
  if (user) void cleanChatPhotos().catch(() => {});
}
export async function refreshThreads() {
  const threads = await rpc<Thread[]>("my_threads").catch(() => null);
  if (threads && state?.user) set({ threads });
}
/** Renvoie la discussion à ouvrir, ou rien si la base refuse. */
export async function openChat(o: { shop?: string; order?: string; product?: string; text?: string }): Promise<string | undefined> {
  if (!(await logged())) return;
  try {
    const thread = await rpc<string>("open_thread", { p_shop: o.shop ?? null, p_order: o.order ?? null });
    set({ draft: { thread, product: o.product, text: o.text } });
    return thread;
  } catch (e) {
    toast(e instanceof UserError ? e.message : "Ça n'a pas marché. Vérifie ta connexion et réessaie.", true);
  }
}
export const dropDraft = () => set({ draft: null });

let started = false;
export function start(seed: State) {
  if (started) return;
  started = true;
  state = { ...seed, seen: readSeen() };
  void refresh();
  onAuth(() => void refresh());
  forgetOldVisitor();
  // L'heure avance et les commandes arrivent : on relit, seulement si l'onglet est visible.
  setInterval(() => {
    if (document.visibilityState === "visible" && state?.user) void refresh();
    else if (state) set({ at: Date.now(), products: withClock(state.products, Date.now()) });
  }, 30_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void refresh();
  });
}

let n = 0;
export function toast(text: string, bad = false) {
  const id = ++n;
  set({ toast: { id, text, bad } });
  setTimeout(() => {
    if (state?.toast?.id === id) set({ toast: null });
  }, bad ? 9000 : 4500);
}

export function askLogin(next = window.location.pathname + window.location.search) {
  // Appelé hors des composants : pas de routeur ici.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/connexion?next=${encodeURIComponent(next)}`);
}

/** Appelle la base, recharge, et affiche l'erreur s'il y en a une. Renvoie undefined en cas d'échec. */
export async function act<T = void>(fn: string, args: Record<string, unknown> = {}, done?: string): Promise<{ data: T } | undefined> {
  try {
    const data = await rpc<T>(fn, args);
    await refresh();
    if (done) toast(done);
    return { data };
  } catch (e) {
    toast(e instanceof UserError ? e.message : "Ça n'a pas marché. Vérifie ta connexion et réessaie.", true);
    void refresh();
  }
}

/** Connecté ? Sur une connexion lente, on attend la réponse avant d'envoyer quelqu'un se connecter. */
export async function logged(): Promise<boolean> {
  if (!state?.ready) await refresh();
  if (state?.user) return true;
  askLogin();
  return false;
}

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export const actions = {
  order(o: Ordering) {
    set({ ordering: o });
  },
  closeOrder() {
    set({ ordering: null });
  },
  async follow(id: string) {
    if (!(await logged()) || !state) return;
    set({ follows: flip(state.follows, id) });
    void act("toggle_follow", { p_shop: id });
  },
  async like(id: string) {
    if (!(await logged()) || !state) return;
    const n = state.likes.includes(id) ? -1 : 1;
    set({ likes: flip(state.likes, id), products: state.products.map((p) => (p.id === id ? { ...p, likes: Math.max(0, (p.likes ?? 0) + n) } : p)) });
    void act("toggle_like", { p_product: id });
  },
  async alert(id: string) {
    if (!(await logged()) || !state) return;
    set({ alerts: flip(state.alerts, id) });
    void act("toggle_alert", { p_product: id });
  },
  read(id?: number) {
    if (!state?.notices.some((x) => !x.read && (id === undefined || x.id === id))) return;
    set({ notices: state.notices.map((x) => (id === undefined || x.id === id ? { ...x, read: true } : x)) });
    void rpc("read_notices", { p_id: id ?? null }).catch(() => {});
  },
  setSelling(on: boolean) {
    if (state?.shop) set({ shop: { ...state.shop, selling: on } });
    return act("set_selling", { p_on: on });
  },
  setAvailable(id: string, on: boolean) {
    if (state) set({ shopProducts: state.shopProducts.map((p) => (p.id === id ? { ...p, available: on } : p)) });
    return act("set_available", { p_product: id, p_on: on });
  },
};

const SEEN = "esp-market:seen";
function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN) ?? "[]");
  } catch {
    return [];
  }
}

/*
 * Compter les visites : un numéro au hasard qui change chaque jour, sans lien avec le compte.
 * On ne peut pas suivre quelqu'un d'un jour à l'autre, donc pas de bandeau. Refus possible sur /confidentialite.
 */
const MEASURE = "esp-market:mesure";
const DAY = "esp-market:jour";
const measureSubs = new Set<() => void>();
export function onMeasure(cb: () => void) {
  measureSubs.add(cb);
  return () => void measureSubs.delete(cb);
}
export function readMeasure(): "oui" | "non" {
  try {
    return localStorage.getItem(MEASURE) === "non" ? "non" : "oui";
  } catch {
    return "non";
  }
}
export function setMeasure(v: "oui" | "non") {
  localStorage.setItem(MEASURE, v);
  if (v === "oui") count();
  else localStorage.removeItem(DAY);
  measureSubs.forEach((f) => f());
}

/** L'ancien numéro, qui durait, est effacé. */
function forgetOldVisitor() {
  try {
    localStorage.removeItem("esp-market:visitor");
  } catch {
    // navigation privée
  }
}

function count(productId?: string) {
  if (readMeasure() !== "oui") return;
  const today = new Date().toISOString().slice(0, 10);
  let [day, id] = (localStorage.getItem(DAY) ?? "").split(" ");
  if (day !== today || !id) {
    [day, id] = [today, crypto.randomUUID()];
    localStorage.setItem(DAY, `${day} ${id}`);
  }
  void rpc("track", { p_visitor: id, p_product: productId ?? null }).catch(() => {});
}

/** Retient les produits déjà vus (sur cet appareil) et compte la visite si c'est permis. */
export function track(productId?: string) {
  try {
    if (productId) {
      const seen = [productId, ...readSeen().filter((x) => x !== productId)].slice(0, 12);
      localStorage.setItem(SEEN, JSON.stringify(seen));
    }
    count(productId);
  } catch {
    // navigation privée : on ne retient rien
  }
}

export function search(s: State, q: string) {
  const words = normalize(q)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    // « chargeurs » trouve « chargeur »
    .map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w));
  if (!words.length) return [];
  return s.products.filter((p) => {
    const v = s.vendors.find((x) => x.id === p.vendorId);
    const hay = normalize(`${p.name} ${p.description} ${p.category} ${v?.shopName ?? ""} ${v?.firstName ?? ""}`);
    return words.every((w) => hay.includes(w));
  });
}
