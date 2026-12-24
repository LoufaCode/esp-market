"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { UserError, removePhotos, uploadPhoto } from "@/lib/backend";
import { CATEGORIES, categoryOf } from "@/lib/catalog";
import { shrink } from "@/lib/image";
import { act, toast, useStore } from "@/lib/store";
import { resolveVideo } from "@/lib/video";
import type { CategoryId, Product } from "@/lib/types";
import { ChipInput } from "./DeliveryFields";
import { ProductImage } from "./ProductCard";
import { Field } from "./ShopForm";
import { Toggle } from "./Toggle";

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
    category: (product ? categoryOf(product.category).id : "manger") as CategoryId,
    description: product?.description ?? "",
    video: product?.video ?? "",
    priceFrom: product?.priceFrom ?? false,
    options: product?.options ?? ([] as string[]),
    available: product?.available ?? true,
    until: product?.until ?? "",
    stock: product?.stock != null ? String(product.stock) : "",
  });
  const up = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  const price = Number(d.price);
  const old = Number(d.oldPrice);
  const badOld = !!d.oldPrice && old <= price;
  const service = d.category === "services";
  const valid = d.name.trim().length >= 2 && price >= 5 && pics.length > 0 && !badOld;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - pics.length);
    e.target.value = "";
    try {
      const blobs = await Promise.all(files.map((f) => shrink(f)));
      setPics((x) => [...x, ...blobs.map((blob) => ({ src: URL.createObjectURL(blob), blob }))].slice(0, 4));
    } catch {
      toast("Cette photo n'a pas pu être lue. Essaie avec une autre.", true);
    }
  };

  const save = async () => {
    if (!valid || busy || !user) return;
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
          unit: d.unit,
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
      className="grid gap-8 md:grid-cols-[300px_1fr]"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div>
        <div className="grid grid-cols-2 gap-2">
          {pics.map((p, i) => (
            <div key={p.src} className={`relative ${i === 0 ? "col-span-2" : ""}`}>
              <ProductImage src={p.src} className="aspect-square rounded-xl" />
              <button type="button" aria-label="Retirer la photo" onClick={() => setPics((x) => x.filter((_, k) => k !== i))} className="absolute right-2 top-2 rounded-lg bg-paper p-1.5">
                <X size={16} />
              </button>
            </div>
          ))}
          {pics.length < 4 && (
            <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line p-3 text-center text-sm hover:border-ink ${pics.length ? "" : "col-span-2"}`}>
              <ImagePlus size={26} />
              <span className="mt-2 font-semibold">{pics.length ? "Une autre" : "Ajouter une photo"}</span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={pick} />
            </label>
          )}
        </div>
        <p className="mt-3 text-sm text-ink-soft">{service ? "Montre ce que tu as déjà fait : c'est ce qui rassure." : "Près d'une fenêtre, sur un fond uni : c'est ce qui fait vendre."} Quatre photos au plus.</p>
      </div>

      <div className="grid content-start gap-5">
        <Field label={service ? "Nom du service" : "Nom du produit"}>
          <input className="field" maxLength={80} value={d.name} onChange={(e) => up({ name: e.target.value })} placeholder={service ? "Affiche ou logo sur mesure" : "Jus de madd 33 cl"} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prix">
            <Money value={d.price} onChange={(price) => up({ price })} />
          </Field>
          <Field label="Ancien prix, si tu fais une promo">
            <Money value={d.oldPrice} onChange={(oldPrice) => up({ oldPrice })} />
            {badOld && <span className="text-sm text-bad">Il doit être plus haut que le prix.</span>}
          </Field>
          <Field label="Catégorie">
            <select className="field" value={d.category} onChange={(e) => up({ category: e.target.value as CategoryId })}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Le prix est pour (facultatif)">
            <input className="field" maxLength={20} value={d.unit} onChange={(e) => up({ unit: e.target.value })} placeholder={service ? "/ heure" : "/ page"} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 accent-navy" checked={d.priceFrom} onChange={(e) => up({ priceFrom: e.target.checked })} />
            C&apos;est un prix de départ, je donne le prix final selon la demande
          </label>
        </div>
        <Field label="Description">
          <textarea className="field min-h-24" maxLength={600} value={d.description} onChange={(e) => up({ description: e.target.value })} placeholder={service ? "Ce que tu fais, en combien de temps, ce que le client doit t'envoyer" : "Ce qu'il y a dedans, l'état, la matière…"} />
        </Field>
        <Field label="Lien d'une vidéo TikTok, YouTube ou Instagram (facultatif)">
          <input className="field" type="text" inputMode="url" maxLength={300} value={d.video} onChange={(e) => up({ video: e.target.value })} placeholder="https://vm.tiktok.com/…" />
        </Field>
        <div>
          <p className="mb-1.5 text-sm font-medium">Tailles, goûts ou couleurs au choix (facultatif)</p>
          <ChipInput items={d.options} onChange={(options) => up({ options })} max={15} maxLength={30} placeholder="41, 42, 43" label="Ajouter un choix" />
          {d.options.length > 0 && <p className="mt-2 text-sm text-ink-soft">Le client devra en choisir un. Même prix pour tous.</p>}
        </div>

        <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <div className="flex items-center justify-between sm:col-span-2">
            <span className="font-medium">En vente</span>
            <Toggle on={d.available} onChange={(available) => up({ available })} label="En vente" />
          </div>
          <Field label="Chaque jour jusqu'à (facultatif)">
            <input type="time" className="field" value={d.until} onChange={(e) => up({ until: e.target.value })} />
          </Field>
          <Field label="Quantité qui reste (facultatif)">
            <input className="field" inputMode="numeric" maxLength={4} value={d.stock} onChange={(e) => up({ stock: e.target.value.replace(/\D/g, "") })} />
          </Field>
          <p className="text-sm text-ink-soft sm:col-span-2">La quantité baisse toute seule à chaque commande.</p>
        </div>

        <div className="flex gap-2">
          <button className="btn btn-madd flex-1 py-3.5" disabled={!valid || busy}>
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

function Money({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <span className="field flex items-center !p-0">
      <input className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 outline-none" inputMode="numeric" maxLength={7} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
      <span className="pr-3.5 text-sm text-ink-soft">FCFA</span>
    </span>
  );
}
