"use client";

/**
 * Données du prototype : gardées dans le navigateur (localStorage).
 * Même forme que la future base Supabase, pour pouvoir brancher le vrai serveur ensuite.
 */
import { useSyncExternalStore } from "react";
import { SEED_PRODUCTS, SEED_VENDORS, SEED_WISHES, normalize, slugify } from "./catalog";
import type { Product, State, Vendor } from "./types";

const KEY = "esp-market:v3";

const seed = (): State => ({
  vendors: SEED_VENDORS,
  products: SEED_PRODUCTS,
  follows: [],
  alerts: [],
  inbox: [],
  wishes: SEED_WISHES,
  me: null,
});

const SERVER_STATE = seed();
let state: State = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...seed(), ...JSON.parse(raw) };
  } catch {
    state = seed();
  }
}

function set(next: (s: State) => State) {
  state = next(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // stockage plein (photos trop lourdes) : on garde l'état en mémoire
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) {
      state = JSON.parse(e.newValue);
      listeners.forEach((x) => x());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStore(): State {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => SERVER_STATE,
  );
}

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

export const actions = {
  /** Clic sur « Commander » : compte une demande pour le vendeur. */
  ordered(productId: string) {
    set((s) => ({ ...s, products: s.products.map((p) => (p.id === productId ? { ...p, orders: p.orders + 1 } : p)) }));
  },
  viewed(productId: string) {
    set((s) => ({ ...s, products: s.products.map((p) => (p.id === productId ? { ...p, views: p.views + 1 } : p)) }));
  },
  toggleFollow(vendorId: string) {
    set((s) => ({
      ...s,
      follows: s.follows.includes(vendorId) ? s.follows.filter((x) => x !== vendorId) : [...s.follows, vendorId],
    }));
  },
  /** « Me prévenir quand c'est dispo ». */
  toggleAlert(productId: string) {
    set((s) => {
      const on = s.alerts.includes(productId);
      return {
        ...s,
        alerts: on ? s.alerts.filter((x) => x !== productId) : [...s.alerts, productId],
        products: s.products.map((p) =>
          p.id === productId ? { ...p, waiting: Math.max(0, p.waiting + (on ? -1 : 1)) } : p,
        ),
      };
    });
  },
  dismissInbox(productId: string) {
    set((s) => ({ ...s, inbox: s.inbox.filter((x) => x !== productId) }));
  },
  /** « Je cherche… » : une demande du campus que les vendeurs voient. */
  wish(text: string) {
    const t = text.trim();
    if (!t) return;
    set((s) => {
      const same = s.wishes.find((w) => normalize(w.text) === normalize(t));
      if (same) return { ...s, wishes: s.wishes.map((w) => (w === same ? { ...w, count: w.count + 1 } : w)) };
      return { ...s, wishes: [{ id: uid("w"), text: t, count: 1, createdAt: Date.now() }, ...s.wishes] };
    });
  },

  // ---- côté vendeur ----
  login(vendorId: string | null) {
    set((s) => ({ ...s, me: vendorId }));
  },
  createShop(v: Pick<Vendor, "shopName" | "firstName" | "promo" | "bio" | "whatsapp" | "color">) {
    const id = uid("v");
    let slug = slugify(v.shopName) || id;
    if (state.vendors.some((x) => x.slug === slug)) slug = `${slug}-${id.slice(-3)}`;
    set((s) => ({
      ...s,
      me: id,
      vendors: [...s.vendors, { ...v, id, slug, selling: true, baseFollowers: 0, createdAt: Date.now() }],
    }));
    return slug;
  },
  updateShop(id: string, patch: Partial<Vendor>) {
    set((s) => ({ ...s, vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
  },
  /** Pause générale de la boutique. Le retour en vente prévient les personnes en attente. */
  setSelling(id: string, selling: boolean) {
    set((s) => {
      const back = selling
        ? s.products.filter((p) => p.vendorId === id && p.available && s.alerts.includes(p.id)).map((p) => p.id)
        : [];
      return {
        ...s,
        vendors: s.vendors.map((v) => (v.id === id ? { ...v, selling } : v)),
        inbox: [...new Set([...s.inbox, ...back])],
        alerts: s.alerts.filter((a) => !back.includes(a)),
        products: s.products.map((p) => (back.includes(p.id) ? { ...p, waiting: 0 } : p)),
      };
    });
  },
  setAvailable(productId: string, available: boolean) {
    set((s) => {
      const pr = s.products.find((p) => p.id === productId);
      const v = s.vendors.find((x) => x.id === pr?.vendorId);
      const notify = available && v?.selling && s.alerts.includes(productId);
      return {
        ...s,
        products: s.products.map((p) => (p.id === productId ? { ...p, available, waiting: available ? 0 : p.waiting } : p)),
        inbox: notify ? [...new Set([...s.inbox, productId])] : s.inbox,
        alerts: notify ? s.alerts.filter((a) => a !== productId) : s.alerts,
      };
    });
  },
  saveProduct(p: Omit<Product, "id" | "orders" | "views" | "waiting" | "createdAt"> & { id?: string }) {
    if (p.id) {
      const id = p.id;
      set((s) => ({ ...s, products: s.products.map((x) => (x.id === id ? { ...x, ...p, id } : x)) }));
      return id;
    }
    const id = uid("p");
    set((s) => ({ ...s, products: [{ ...p, id, orders: 0, views: 0, waiting: 0, createdAt: Date.now() }, ...s.products] }));
    return id;
  },
  deleteProduct(id: string) {
    set((s) => ({ ...s, products: s.products.filter((p) => p.id !== id) }));
  },
  /** Remet la démo à zéro. */
  reset() {
    set(() => seed());
  },
};

export function followersOf(s: State, v: Vendor) {
  return v.baseFollowers + (s.follows.includes(v.id) ? 1 : 0);
}

export function search(s: State, q: string) {
  const words = normalize(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return s.products.filter((p) => {
    const v = s.vendors.find((x) => x.id === p.vendorId);
    const hay = normalize(`${p.name} ${p.description} ${p.category} ${v?.shopName ?? ""} ${v?.firstName ?? ""}`);
    return words.every((w) => hay.includes(w));
  });
}
