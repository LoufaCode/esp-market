"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { UserError, removePhotos, uploadPhoto } from "@/lib/backend";
import { CLASSES, classesOf, DEPARTMENTS, formatPhone, inkOn, joinPromo, SHOP_COLORS, splitPromo, STAFF } from "@/lib/catalog";
import { shrink, square } from "@/lib/image";
import { act, toast, useStore } from "@/lib/store";
import type { Delivery, MyShop, Pay } from "@/lib/types";
import { Cover, CoverEditor } from "./Cover";
import { DeliveryFields } from "./DeliveryFields";
import { PayPicker } from "./Pay";
import { lostDraft, PhotoInput } from "./PhotoInput";
import { ShopLogo } from "./ProductCard";

export type ShopDraft = Pick<MyShop, "shopName" | "firstName" | "promo" | "bio" | "whatsapp" | "color" | "logo" | "cover"> & { fullName: string; delivery: Delivery | null; pay: Pay[] };
const EMPTY: ShopDraft = { shopName: "", firstName: "", fullName: "", promo: "", bio: "", whatsapp: "", color: SHOP_COLORS[0], logo: null, cover: null, delivery: null, pay: [] };

/**
 * Formulaire de boutique. À l'ouverture, seulement l'essentiel ; le logo, la couverture, la couleur,
 * la phrase et la livraison se règlent ensuite dans « Modifier », où la boutique se dessine au-dessus.
 */
export function ShopForm({ initial, submit, onSubmit }: { initial?: MyShop; submit: string; onSubmit: (d: ShopDraft & { terms: boolean }) => Promise<boolean> }) {
  const { user } = useStore();
  const [d, setD] = useState<ShopDraft>(() => {
    if (!initial) return { ...EMPTY, whatsapp: user?.phone ? formatPhone(user.phone) : "", ...lostDraft<ShopDraft>("couverture"), ...lostDraft<ShopDraft>("logo"), logo: null, cover: null };
    const { shopName, firstName, fullName, promo, bio, whatsapp, color, logo, cover, delivery, pay } = initial;
    return { shopName, firstName, fullName: fullName ?? "", promo, bio, whatsapp: formatPhone(whatsapp), color, logo, cover, delivery: delivery ?? null, pay: pay ?? [] };
  });
  // Images choisies mais pas encore envoyées.
  const [files, setFiles] = useState<{ logo?: Blob; cover?: Blob }>({});
  const [terms, setTerms] = useState(!!initial);
  const [busy, setBusy] = useState(false);
  const up = (patch: Partial<ShopDraft>) => setD((x) => ({ ...x, ...patch }));
  // À l'ouverture, le prénom vient du nom complet : une question de moins.
  const firstName = initial ? d.firstName : (d.fullName.trim().split(/\s+/)[0] ?? "").slice(0, 40);
  const { cls, dept } = splitPromo(d.promo);
  // Une classe qui n'existe pas dans le nouveau département ne reste pas dans la case.
  const setDept = (next: string) => up({ promo: joinPromo((dept === STAFF) !== (next === STAFF) || (CLASSES.includes(cls) && !classesOf(next).includes(cls)) ? "" : cls, next) });
  const phone = d.whatsapp.replace(/\D/g, "");
  // Ce qui manque encore, dans l'ordre de la page : le bouton le dit au lieu de rester gris.
  const missing = [
    d.shopName.trim().length < 2 && { id: "b-shop", text: "le nom de la boutique" },
    !!initial && !d.firstName.trim() && { id: "b-first", text: "ton prénom" },
    !/\S{2,}\s+\S{2,}/.test(d.fullName.trim()) && { id: "b-full", text: "ton prénom et ton nom de famille" },
    !dept && { id: "b-dept", text: "ton département" },
    cls.trim().length < 2 && { id: "b-promo", text: dept === STAFF ? "ton service" : "ta classe" },
    phone.length < 9 && { id: "b-phone", text: "ton numéro WhatsApp" },
    !d.pay.length && { id: "b-pay", text: "comment on te paie" },
    !!d.delivery && !d.delivery.places.length && { id: "b-places", text: "un endroit où tu apportes" },
    !terms && { id: "b-terms", text: "ton accord avec les règles" },
  ].filter((x) => !!x);
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const showMissing = () => {
    setTried(true);
    const el = form.current?.querySelector<HTMLElement>(`#${missing[0].id}`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    (el?.matches("input, select") ? el : el?.querySelector<HTMLElement>("input:not([type=checkbox])"))?.focus({ preventScroll: true });
  };

  // Boutique déjà ouverte : l'image part dès qu'on la choisit, sans attendre « Enregistrer ».
  const [sending, setSending] = useState<"logo" | "cover" | null>(null);
  const send = async (kind: "logo" | "cover", blob: Blob | null) => {
    if (!user) return;
    const old = initial?.[kind] ?? null;
    let path: string | null = null;
    let ok = false;
    setSending(kind);
    try {
      path = blob && (await uploadPhoto(user.id, blob));
      ok = !!(await act("set_shop_image", { p_kind: kind, p_path: path }, blob ? "Image enregistrée" : "Image retirée"));
    } catch (e) {
      toast(e instanceof UserError ? e.message : "L'image n'est pas partie. Réessaie.", true);
    }
    up({ [kind]: ok ? path : old });
    const gone = ok ? old : path;
    if (gone) void removePhotos([gone]);
    setSending(null);
  };
  const keep = async (kind: "logo" | "cover", blob: Blob) => {
    up({ [kind]: URL.createObjectURL(blob) });
    if (initial) await send(kind, blob);
    else setFiles((x) => ({ ...x, [kind]: blob }));
  };
  // La couverture passe d'abord par le cadrage : la plupart des gens envoient un logo ou une photo en hauteur.
  const [framing, setFraming] = useState<{ url: string; width: number; height: number } | null>(null);
  const pick = (kind: "logo" | "cover") => async ([file]: File[]) => {
    if (sending) return;
    try {
      if (kind === "logo") return await keep(kind, await square(file));
      const url = URL.createObjectURL(await shrink(file, 1800));
      const el = new Image();
      await new Promise((ok, no) => ((el.onload = ok), (el.onerror = no), (el.src = url)));
      setFraming({ url, width: el.naturalWidth, height: el.naturalHeight });
    } catch (x) {
      toast(x instanceof UserError ? x.message : "Cette image n'a pas pu être lue. Essaie avec une autre.", true);
    }
  };
  const clear = (kind: "logo" | "cover") => {
    if (initial) return void send(kind, null);
    setFiles((x) => ({ ...x, [kind]: undefined }));
    up({ [kind]: null });
  };

  const save = async () => {
    if (busy || !user) return;
    if (missing.length) return showMissing();
    setBusy(true);
    const sent: string[] = [];
    let ok = false;
    try {
      const out = { ...d, firstName };
      for (const kind of ["logo", "cover"] as const) {
        const blob = files[kind];
        if (blob) sent.push((out[kind] = await uploadPhoto(user.id, blob)));
      }
      ok = await onSubmit({ ...out, terms });
      const old = [initial?.logo, initial?.cover].filter((x): x is string => !!x && x !== out.logo && x !== out.cover);
      // Refusé : on retire ce qu'on vient d'envoyer. Accepté : on retire les anciennes images.
      void removePhotos(ok ? old : sent);
    } catch (e) {
      void removePhotos(sent);
      toast(e instanceof UserError ? e.message : "L'image n'est pas partie. Réessaie.", true);
    }
    setBusy(false);
  };

  return (
    <form
      ref={form}
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {initial && (
        <>
      <div>
        <label className="relative block aspect-[5/2] cursor-pointer overflow-hidden rounded-[14px] focus-within:outline-2 focus-within:outline-offset-2" style={{ background: d.color }}>
          {d.cover && (
            <Cover src={d.cover} eager />
          )}
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg bg-paper px-3 py-1.5 text-sm font-semibold">
            <ImagePlus size={16} /> {sending === "cover" ? "Envoi…" : d.cover ? "Changer la couverture" : "Photo de couverture"}
          </span>
          <PhotoInput name="couverture" label="Choisir la photo de couverture" draft={d} onFiles={pick("cover")} />
        </label>
        <div className="flex items-end gap-3 px-3">
          <label className="relative -mt-8 shrink-0 cursor-pointer rounded-[14px] border-4 border-paper bg-paper focus-within:outline-2">
            <ShopLogo vendor={{ shopName: d.shopName || "Ma boutique", color: d.color, logo: d.logo }} size={76} />
            <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-lg bg-navy text-white">
              <ImagePlus size={15} />
            </span>
            <PhotoInput name="logo" label="Choisir le logo de la boutique" draft={d} onFiles={pick("logo")} />
          </label>
          <div className="min-w-0 pt-2.5">
            <p className="truncate text-lg font-bold">{d.shopName || "Ma boutique"}</p>
            <p className="truncate text-sm text-ink-soft">{[d.firstName, d.promo].filter(Boolean).join(", ") || "Ton prénom, ta classe"}</p>
          </div>
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 text-sm text-ink-soft">
          <span role="status">{sending ? "Envoi de ton image…" : "Touche une image pour la changer. Elle s'enregistre toute seule."}</span>
          {d.logo && (
            <button type="button" className="underline" onClick={() => clear("logo")}>
              Retirer le logo
            </button>
          )}
          {d.cover && (
            <button type="button" className="underline" onClick={() => clear("cover")}>
              Retirer la couverture
            </button>
          )}
        </p>
        {framing && <CoverEditor photo={framing} close={() => setFraming(null)} onDone={(b) => keep("cover", b)} />}
      </div>
        </>
      )}

      <Field label="Nom de la boutique">
        <input id="b-shop" className="field" maxLength={40} value={d.shopName} onChange={(e) => up({ shopName: e.target.value })} placeholder="Madd & Co" />
      </Field>
      {initial && (
        <>
      <Field label="Prénom affiché aux clients">
        <input id="b-first" className="field" maxLength={40} value={d.firstName} onChange={(e) => up({ firstName: e.target.value })} />
      </Field>
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
        <Field label="Ton département">
          <select id="b-dept" className="field" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="" disabled>
              Choisis dans la liste
            </option>
            {DEPARTMENTS.map((x) => (
              <option key={x}>{x}</option>
            ))}
            <option value={STAFF}>Je travaille à l&apos;ESP</option>
          </select>
        </Field>
        <Field label={dept === STAFF ? "Ton service" : "Ta classe"}>
          <input id="b-promo" className="field" maxLength={20} list={dept === STAFF ? undefined : "b-classes"} autoComplete="off" value={cls} onChange={(e) => up({ promo: joinPromo(e.target.value, dept) })} placeholder={dept === STAFF ? "Bibliothèque" : "DIT1"} />
          <datalist id="b-classes">
            {classesOf(dept).map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </Field>
      </div>
      <Field label="Ton prénom et ton nom de famille">
        <input id="b-full" className="field" maxLength={80} autoComplete="name" value={d.fullName} onChange={(e) => up({ fullName: e.target.value })} placeholder="Awa Ndiaye" />
        <span className="text-sm text-ink-soft">{initial ? "Seule l'équipe du site le voit, pour savoir qui vend." : `Les clients voient seulement ${firstName ? `« ${firstName} »` : "ton prénom"}. Le reste est pour l'équipe du site.`}</span>
      </Field>
      <Field label="Numéro WhatsApp">
        <div id="b-phone" className="field flex items-center !p-0">
          <span className="border-r border-line px-3 text-sm font-semibold text-ink-soft">+221</span>
          <input className="min-w-0 flex-1 bg-transparent px-3 py-2.5 outline-none" inputMode="tel" value={d.whatsapp} onChange={(e) => up({ whatsapp: e.target.value })} placeholder="77 123 45 67" />
        </div>
      </Field>
      {initial && (
        <>
      <Field label="Ce que tu vends (facultatif)">
        <input className="field" maxLength={160} value={d.bio} onChange={(e) => up({ bio: e.target.value })} placeholder="Madd et jus frais tous les midis" />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Couleur de la boutique</legend>
        <div className="flex flex-wrap gap-2">
          {SHOP_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => up({ color: c })}
              aria-label={`Couleur ${c}`}
              aria-pressed={d.color === c}
              className={`h-11 w-11 rounded-full ring-offset-2 transition ${d.color === c ? "ring-2 ring-ink" : ""}`}
              style={{ background: c }}
            />
          ))}
          <label className={`relative grid h-11 cursor-pointer place-items-center rounded-full border border-line px-3 text-sm ring-offset-2 focus-within:ring-2 ${SHOP_COLORS.includes(d.color) ? "" : "ring-2 ring-ink"}`} style={SHOP_COLORS.includes(d.color) ? undefined : { background: d.color, color: inkOn(d.color) }}>
            Autre
            <input type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Choisir une autre couleur" value={d.color} onChange={(e) => up({ color: e.target.value.toLowerCase() })} />
          </label>
        </div>
      </fieldset>
        </>
      )}

      <div id="b-pay" role="group" aria-label="Comment on te paie">
        <p className="mb-1.5 text-sm font-medium">Comment on te paie</p>
        <PayPicker value={d.pay} onChange={(pay) => up({ pay })} />
      </div>
      {initial && (
        <>
      <div id="b-places">
        <DeliveryFields value={d.delivery} onChange={(delivery) => up({ delivery })} />
      </div>
        </>
      )}

      {!initial && (
        <label id="b-terms" className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-madd" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>
            J&apos;accepte les{" "}
            <Link href="/regles" target="_blank" className="underline">
              règles des vendeurs
            </Link>{" "}
            et les{" "}
            <Link href="/conditions" target="_blank" className="underline">
              conditions d&apos;utilisation
            </Link>
            . Je suis responsable de ce que je vends.
          </span>
        </label>
      )}
      {tried && missing.length > 0 && (
        <p role="alert" className="font-medium text-bad">
          Il manque {missing.map((x) => x.text).join(", ")}.
        </p>
      )}
      <button className="btn btn-madd mt-2 py-3.5" disabled={busy || !!sending}>
        {busy ? "Envoi…" : submit}
      </button>
    </form>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
