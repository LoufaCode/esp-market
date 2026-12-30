"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronDown, ImagePlus, X } from "lucide-react";
import { UserError, removePhotos, uploadPhoto } from "@/lib/backend";
import { CATEGORIES, categoryOf, unitOf } from "@/lib/catalog";
import { shrink } from "@/lib/image";
import { act, toast, useStore } from "@/lib/store";
import { resolveVideo } from "@/lib/video";
import type { CategoryId, Product } from "@/lib/types";
import { ChipInput } from "./DeliveryFields";
import { lostDraft, PhotoInput } from "./PhotoInput";
import { ProductImage } from "./ProductCard";
import { Field } from "./ShopForm";
import { Toggle } from "./Toggle";

/** Ce que les clients demandent toujours, rayon par rayon. Un conseil, jamais une obligation. */
const HINTS: Record<CategoryId, string> = {
  manger: "Dis ce qu'il y a dedans, surtout arachide, lait, œuf ou crustacés, et quand c'est préparé.",
  boissons: "Dis la quantité, si c'est sucré ou frais, et quand c'est préparé.",
  mode: "Dis les tailles, la matière, et si c'est neuf ou déjà porté.",
  accessoires: "Sacs, bijoux, montres, porte-clés. Dis la matière, la taille, et si c'est neuf.",
  chaussures: "Dis les pointures qui restent, et si c'est neuf ou déjà porté.",
  beaute: "Dis la marque, la quantité, et si c'est neuf et fermé.",
  parfums: "Dis la marque, la quantité en ml, et si c'est pour homme, femme ou les deux.",
  jeux: "Cartes, jouets, crochet, mangas. Dis l'état et s'il manque une pièce.",
  maison: "Dis les dimensions et l'état.",
  tech: "Dis l'état, ce qui est fourni avec, et ce qui ne marche pas.",
  fournitures: "Dis l'état, l'édition ou la matière.",
  services: "Dis en combien de temps tu le fais, et ce que le client doit t'envoyer.",
};

type Pic = { src: string; blob?: Blob };

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const { user } = useStore();
  const [pics, setPics] = useState<Pic[]>(product?.images.map((src) => ({ src })) ?? []);
  const [busy, setBusy] = useState(false);
  const [d, setD] = useState({
    name: product?.name ?? "",
    price: product ? String(product.price) : "",
    unit: product?.unit ?? "",
    oldPrice: product?.oldPrice ? String(product.oldPrice) : "",
    category: (product ? categoryOf(product.category).id : "") as CategoryId | "",
    description: product?.description ?? "",
    video: product?.video ?? "",
    priceFrom: product?.priceFrom ?? false,
    options: product?.options ?? ([] as string[]),
    available: product?.available ?? true,
    until: product?.until ?? "",
    stock: product?.stock != null ? String(product.stock) : "",
    ...lostDraft<object>("produit"),
  });
  const up = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  const price = Number(d.price);
  const old = Number(d.oldPrice);
  const badOld = !!d.oldPrice && old <= price;
  const service = d.category === "services";
  // Ce qui manque encore, dans l'ordre de la page : le bouton le dit au lieu de rester gris.
  const missing = [
    !pics.length && { id: "p-photo", text: "une photo" },
    d.name.trim().length < 2 && { id: "p-name", text: "le nom" },
    price < 5 && { id: "p-price", text: d.price ? "un prix d'au moins 5 FCFA" : "le prix" },
    !d.category && { id: "p-cat", text: "la catégorie" },
    badOld && { id: "p-old", text: "" },
  ].filter((x) => !!x);
  const [tried, setTried] = useState(false);
  // Les réglages facultatifs restent repliés, sauf si le vendeur en a déjà rempli un.
  const [more, setMore] = useState(!!product && !!(product.oldPrice || product.unit || product.video || product.priceFrom || product.options?.length || product.until || product.stock != null));
  const form = useRef<HTMLFormElement>(null);
  const showMissing = () => {
    setTried(true);
    if (missing[0].id === "p-old") setMore(true);
    requestAnimationFrame(() => {
      const el = form.current?.querySelector<HTMLElement>(`#${missing[0].id}`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      (el?.matches("input") ? el : el?.querySelector<HTMLElement>("input"))?.focus({ preventScroll: true });
    });
  };

  const pick = async (files: File[]) => {
    // Une par une : un petit téléphone n'a pas la mémoire pour quatre à la fois, et une photo illisible ne bloque pas les autres.
    for (const f of files.slice(0, 4 - pics.length)) {
      try {
        const blob = await shrink(f);
        setPics((x) => [...x, { src: URL.createObjectURL(blob), blob }].slice(0, 4));
      } catch (x) {
        toast(x instanceof UserError ? x.message : "Cette photo n'a pas pu être lue. Essaie avec une autre.", true);
      }
    }
  };

  const save = async () => {
    if (busy || !user) return;
    if (missing.length) return showMissing();
    setBusy(true);
    try {
      const video = d.video.trim() ? await resolveVideo(d.video) : null;
      if (d.video.trim() && !video) throw new UserError("Ce lien vidéo n'est pas reconnu. Copie-le depuis TikTok, YouTube ou Instagram.");
      const images: string[] = [];
      for (const p of pics) images.push(p.blob ? await uploadPhoto(user.id, p.blob) : p.src);
      setPics(images.map((src) => ({ src })));
      const ok = await act("save_product", {
        p: {
          id: product?.id ?? null,
          name: d.name,
          price,
          oldPrice: old || null,
          unit: unitOf(d.unit),
          category: d.category,
          images,
          description: d.description,
          video,
          options: d.options,
          priceFrom: d.priceFrom,
          available: d.available,
          until: d.until || null,
          stock: d.stock === "" ? null : Number(d.stock),
        },
      }, product ? "Enregistré" : "Produit ajouté");
      if (ok) {
        void removePhotos(product?.images.filter((x) => !images.includes(x)) ?? []);
        return router.push("/vendeur");
      }
    } catch (e) {
      toast(e instanceof UserError ? e.message : "La photo n'est pas partie. Réessaie.", true);
    }
    setBusy(false);
  };

  return (
    <form
      ref={form}
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[300px_minmax(0,1fr)]"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div id="p-photo">
        <div className="grid grid-cols-2 gap-2">
          {pics.map((p, i) => (
            <div key={p.src} className={`relative ${i === 0 ? "col-span-2" : ""}`}>
              <ProductImage src={p.src} className="aspect-square rounded-xl" />
              <button type="button" aria-label="Retirer la photo" onClick={() => setPics((x) => x.filter((_, k) => k !== i))} className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-lg bg-paper">
                <X size={16} />
              </button>
            </div>
          ))}
          {pics.length < 4 && (
            <label className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line p-3 text-center text-sm hover:border-ink ${pics.length ? "" : "col-span-2"}`}>
              <ImagePlus size={26} />
              <span className="mt-2 font-semibold">{pics.length ? "Une autre" : "Ajouter une photo"}</span>
              <PhotoInput name="produit" label="Ajouter une photo" multiple draft={d} onFiles={pick} />
            </label>
          )}
        </div>
        <p className="mt-3 text-sm text-ink-soft">{service ? "Montre ce que tu as déjà fait : c'est ce qui rassure." : "Près d'une fenêtre, sur un fond uni : c'est ce qui fait vendre."} Quatre photos au plus.</p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5">
        <Field label={service ? "Nom du service" : "Nom du produit"}>
          <input id="p-name" className="field" maxLength={80} value={d.name} onChange={(e) => up({ name: e.target.value })} placeholder={service ? "Affiche ou logo sur mesure" : "Jus de madd 33 cl"} />
        </Field>
        <div id="p-price">
          <Field label="Prix">
            <Money value={d.price} onChange={(price) => up({ price })} />
          </Field>
          {service && <PriceFrom on={d.priceFrom} onChange={(priceFrom) => up({ priceFrom })} />}
        </div>
        <fieldset id="p-cat">
          <legend className="mb-1.5 text-sm font-medium">Catégorie</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <label key={c.id} className="cursor-pointer rounded-lg border border-line px-3.5 py-2.5 text-sm font-medium hover:border-ink has-[:checked]:border-[#ff6b1a] has-[:checked]:bg-[#ff6b1a] has-[:checked]:text-[#0f1a3c] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2">
                <input type="radio" name="category" className="sr-only" checked={d.category === c.id} onChange={() => up({ category: c.id })} />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Description (facultatif)">
          <textarea className="field min-h-24" maxLength={600} value={d.description} onChange={(e) => up({ description: e.target.value })} placeholder={service ? "Ce que tu fais, en combien de temps, ce que le client doit t'envoyer" : "Ce qu'il y a dedans, l'état, la matière…"} />
          {d.category && <span className="text-sm text-ink-soft">{HINTS[d.category]}</span>}
        </Field>

        {product && (
          <div className="flex items-center justify-between border-t border-line pt-5">
            <span className="font-medium">En vente</span>
            <Toggle on={d.available} onChange={(available) => up({ available })} label="En vente" />
          </div>
        )}

        <div className="rounded-[14px] border border-line">
          <button type="button" aria-expanded={more} aria-controls="p-more" onClick={() => setMore(!more)} className="flex w-full items-center justify-between gap-4 p-4 text-left">
            <span>
              <span className="block font-semibold">Plus d&apos;options</span>
              <span className="text-sm text-ink-soft">Tailles, quantité, promo, horaire, vidéo. Tu peux passer.</span>
            </span>
            <ChevronDown size={20} className={`shrink-0 transition-transform ${more ? "rotate-180" : ""}`} />
          </button>
          {more && (
            <div id="p-more" className="grid grid-cols-[minmax(0,1fr)] gap-5 border-t border-line p-4">
              <div>
                <p className="mb-1.5 text-sm font-medium">Tailles, goûts ou couleurs au choix</p>
                <ChipInput items={d.options} onChange={(options) => up({ options })} max={15} maxLength={30} placeholder="41, 42, 43" label="Ajouter un choix" />
                {d.options.length > 0 && <p className="mt-2 text-sm text-ink-soft">Le client devra en choisir un. Même prix pour tous.</p>}
              </div>
              <div className="grid items-start gap-4 sm:grid-cols-2">
                <Field label="Quantité qui reste">
                  <input className="field" inputMode="numeric" maxLength={4} value={d.stock} onChange={(e) => up({ stock: e.target.value.replace(/\D/g, "") })} />
                  <span className="text-sm text-ink-soft">Elle baisse toute seule à chaque commande.</span>
                </Field>
                <Field label="En vente chaque jour jusqu'à">
                  <input type="time" className="field" value={d.until} onChange={(e) => up({ until: e.target.value })} />
                </Field>
                <div id="p-old">
                  <Field label="Ancien prix, si tu fais une promo">
                    <Money value={d.oldPrice} onChange={(oldPrice) => up({ oldPrice })} />
                    {badOld && <span className="text-sm text-bad">Il doit être plus haut que le prix.</span>}
                  </Field>
                </div>
                <Field label="Ce prix, c'est pour combien ? Pas le prix, la quantité.">
                  <input className="field" maxLength={20} value={d.unit} onChange={(e) => up({ unit: e.target.value })} placeholder={service ? "/ heure" : "/ paquet de 6"} />
                </Field>
              </div>
              {!service && <PriceFrom on={d.priceFrom} onChange={(priceFrom) => up({ priceFrom })} />}
              <Field label="Lien d'une vidéo TikTok, YouTube ou Instagram">
                <input className="field" type="text" inputMode="url" maxLength={300} value={d.video} onChange={(e) => up({ video: e.target.value })} placeholder="https://vm.tiktok.com/…" />
              </Field>
            </div>
          )}
        </div>

        {tried && missing.length > 0 && (
          <p role="alert" className="font-medium text-bad">
            {missing[0].id === "p-old" ? "L'ancien prix doit être plus haut que le prix." : `Il manque ${missing.filter((x) => x.id !== "p-old").map((x) => x.text).join(", ")}.`}
          </p>
        )}
        <div className="flex gap-2">
          <button className="btn btn-madd flex-1 py-3.5" disabled={busy}>
            {busy ? "Envoi…" : product ? "Enregistrer" : "Mettre en vente"}
          </button>
          {product && (
            <button
              type="button"
              className="btn btn-ghost text-bad"
              onClick={async () => {
                if (!confirm(`Supprimer « ${product.name} » ?`)) return;
                if (await act("delete_product", { p_product: product.id }, "Produit supprimé")) {
                  void removePhotos(product.images);
                  router.push("/vendeur");
                }
              }}
            >
              Supprimer
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

function PriceFrom({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4 shrink-0 accent-navy" checked={on} onChange={(e) => onChange(e.target.checked)} />
      C&apos;est un prix de départ, je donne le prix final selon la demande
    </label>
  );
}

function Money({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <span className="field flex items-center !p-0">
      <input className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 outline-none" inputMode="numeric" maxLength={7} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
      <span className="pr-3.5 text-sm text-ink-soft">FCFA</span>
    </span>
  );
}
