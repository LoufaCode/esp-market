"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, RefreshCw, Trash2, X } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/client";
import { timeFromUntil } from "@/lib/time";
import { PRICE_CONFIRM } from "@/lib/validation";
import { deleteProduct, saveProduct, type ProductDraft } from "@/app/actions/product";
import type { Product } from "@/lib/types";
import { Price, ProductImage } from "./ProductCard";
import { Field } from "./Field";
import { Toggle } from "./Toggle";
import { toast } from "./Toast";

/** Réduit la photo (1200 px max, WebP) avant l'envoi : rapide même avec peu de réseau. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Ce fichier n'est pas une image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Photo trop lourde (15 Mo maximum).");
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Ton navigateur ne peut pas préparer la photo.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.8));
  if (!blob) throw new Error("Impossible de préparer la photo.");
  return blob;
}

export function ProductForm({ product, ownerId }: { product?: Product; ownerId: string }) {
  const router = useRouter();
  const [d, setD] = useState<ProductDraft>({
    id: product?.id,
    name: product?.name ?? "",
    price: product ? String(product.price) : "",
    oldPrice: product?.oldPrice ? String(product.oldPrice) : "",
    unit: product?.unit ?? "",
    category: product?.category ?? "manger",
    imagePath: product?.imagePath ?? "",
    gallery: product?.gallery ?? [],
    description: product?.description ?? "",
    available: product?.available ?? true,
    until: timeFromUntil(product?.until ?? null),
    stock: product?.stock !== null && product?.stock !== undefined ? String(product.stock) : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const up = (patch: Partial<ProductDraft>) => setD((x) => ({ ...x, ...patch }));
  const price = Number(d.price) || 0;
  const old = Number(d.oldPrice) || 0;
  const needsConfirm = price >= PRICE_CONFIRM;

  async function upload(file: File): Promise<string | null> {
    setUploading(true);
    try {
      const blob = await shrink(file);
      const path = `${ownerId}/${crypto.randomUUID()}.webp`;
      const { error } = await createClient().storage.from("products").upload(path, blob, { contentType: "image/webp", upsert: false });
      if (error) throw new Error(/row-level|policy|security/i.test(error.message) ? "Envoi refusé (compte suspendu ou limite du jour atteinte)." : "L'envoi de la photo a échoué. Vérifie ta connexion et réessaie.");
      return path;
    } catch (e) {
      toast((e as Error).message, "error");
      return null;
    } finally {
      setUploading(false);
    }
  }

  const pickMain = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const path = await upload(f);
    if (path) up({ imagePath: path });
  };
  const pickExtra = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const path = await upload(f);
    if (path) setD((x) => ({ ...x, gallery: [...x.gallery, path].slice(0, 4) }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    start(async () => {
      const r = await saveProduct(d);
      if (!r.ok) {
        setErrors(r.fields ?? {});
        setFormError(r.error);
        toast(r.error, "error");
        return;
      }
      setErrors({});
      toast(r.message ?? "Enregistré.");
      router.push("/vendeur");
    });
  };

  return (
    <form className="grid gap-4 lg:grid-cols-[340px_1fr]" onSubmit={submit} noValidate>
      <div className="grid content-start gap-4 lg:sticky lg:top-36">
        <div className="rounded-2xl bg-white p-4">
          <p className="mb-2 text-sm font-medium text-ink-soft" id="photo-label">
            Photo principale
          </p>
          {d.imagePath ? (
            <div className="relative">
              <ProductImage path={d.imagePath} name={d.name || "Photo du produit"} sizes="340px" className="aspect-square rounded-xl" />
              <label className="btn absolute bottom-3 right-3 cursor-pointer bg-white text-sm shadow-lg focus-within:ring-2 focus-within:ring-madd">
                <RefreshCw size={16} aria-hidden="true" /> Changer
                <input type="file" accept="image/*" className="sr-only" onChange={pickMain} aria-labelledby="photo-label" />
              </label>
            </div>
          ) : (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-page text-center hover:border-madd hover:bg-madd-soft focus-within:ring-2 focus-within:ring-madd">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-madd-dark shadow-sm" aria-hidden="true">
                <ImagePlus size={26} />
              </span>
              <span className="mt-3 font-semibold">{uploading ? "Envoi de la photo…" : "Ajoute une photo"}</span>
              <span className="mt-1 max-w-[220px] text-sm text-ink-soft">Fond propre et bonne lumière : c&apos;est ce qui fait vendre.</span>
              <input type="file" accept="image/*" className="sr-only" onChange={pickMain} aria-labelledby="photo-label" />
            </label>
          )}
          {errors.imagePath && <p className="field-error mt-1">{errors.imagePath}</p>}
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Autres photos">
            {d.gallery.map((g) => (
              <div key={g} className="relative">
                <ProductImage path={g} name="" sizes="64px" className="h-16 w-16 rounded-lg" />
                <button type="button" onClick={() => up({ gallery: d.gallery.filter((x) => x !== g) })} aria-label="Retirer cette photo" className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-white shadow">
                  <X size={14} />
                </button>
              </div>
            ))}
            {d.gallery.length < 4 && d.imagePath && (
              <label className="grid h-16 w-16 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-ink-soft hover:border-madd focus-within:ring-2 focus-within:ring-madd">
                <ImagePlus size={20} aria-hidden="true" />
                <span className="sr-only">Ajouter une autre photo</span>
                <input type="file" accept="image/*" className="sr-only" onChange={pickExtra} />
              </label>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4" aria-hidden="true">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Aperçu</p>
          <div className="mt-3 flex gap-3">
            <ProductImage path={d.imagePath || null} name="" sizes="80px" className="h-20 w-20 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="truncate text-sm">{d.name || "Nom du produit"}</p>
              <Price value={price} className="text-lg" />
              {old > price && <p className="text-xs text-ink-soft line-through">{old.toLocaleString("fr-FR")} FCFA</p>}
              <p className={`text-xs font-medium ${d.available ? "text-ok" : "text-ink-soft"}`}>
                {d.available ? (d.until ? `Dispo jusqu'à ${d.until.replace(":", " h ")}` : "Disponible") : "Indisponible"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid content-start gap-4">
        <section className="grid gap-4 rounded-2xl bg-white p-5">
          <h2 className="font-semibold">Le produit</h2>
          <Field label="Nom" error={errors.name}>
            {(p) => <input {...p} className="field" value={d.name} maxLength={80} onChange={(e) => up({ name: e.target.value })} placeholder="Jus de madd 33 cl" required />}
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink-soft">Catégorie</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <label key={c.id} className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl border-[1.5px] px-3.5 text-sm font-medium focus-within:ring-2 focus-within:ring-madd ${d.category === c.id ? "border-navy bg-navy text-white" : "border-line hover:border-ink-soft"}`}>
                  <input type="radio" name="category" value={c.id} checked={d.category === c.id} onChange={() => up({ category: c.id })} className="sr-only" />
                  {c.label}
                </label>
              ))}
            </div>
            {errors.category && <p className="field-error mt-1">{errors.category}</p>}
          </fieldset>
          <Field label="Description" error={errors.description}>
            {(p) => <textarea {...p} className="field min-h-24" value={d.description} maxLength={1000} onChange={(e) => up({ description: e.target.value })} placeholder="Taille, goût, options, lieu de remise…" />}
          </Field>
        </section>

        <section className="grid gap-4 rounded-2xl bg-white p-5">
          <h2 className="font-semibold">Prix</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Prix (FCFA)" error={errors.price}>
              {(p) => <input {...p} className="field" inputMode="numeric" value={d.price} onChange={(e) => up({ price: e.target.value.replace(/\D/g, "").slice(0, 7), priceConfirmed: false })} required />}
            </Field>
            <Field label="Unité (facultatif)" error={errors.unit}>
              {(p) => <input {...p} className="field" value={d.unit} maxLength={20} onChange={(e) => up({ unit: e.target.value })} placeholder="/ page" />}
            </Field>
            <Field label="Ancien prix (vraie promo)" error={errors.oldPrice} hint="Seulement si tu as vraiment baissé le prix.">
              {(p) => <input {...p} className="field" inputMode="numeric" value={d.oldPrice} onChange={(e) => up({ oldPrice: e.target.value.replace(/\D/g, "").slice(0, 7) })} />}
            </Field>
          </div>
          {needsConfirm && (
            <label className="flex items-start gap-2.5 rounded-xl bg-[#fff4d6] p-3 text-sm text-[#5c3d00]">
              <input type="checkbox" checked={Boolean(d.priceConfirmed)} onChange={(e) => up({ priceConfirmed: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0" />
              Je confirme le prix de {price.toLocaleString("fr-FR")} FCFA (pas de zéro en trop).
            </label>
          )}
        </section>

        <section className="grid gap-4 rounded-2xl bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Disponible</h2>
              <p className="text-sm text-ink-soft">Coupe quand tu n&apos;en as plus : les clients pourront demander à être prévenus.</p>
            </div>
            <Toggle big on={d.available} onChange={(available) => up({ available })} label="Disponible" />
          </div>
          {d.available && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Jusqu'à quelle heure aujourd'hui (facultatif)" error={errors.until} hint="Après cette heure, le produit passe tout seul en « indisponible ».">
                {(p) => <input {...p} type="time" className="field" value={d.until} onChange={(e) => up({ until: e.target.value })} />}
              </Field>
              <Field label="Quantité restante (facultatif)" error={errors.stock} hint="À zéro, le produit est coupé automatiquement.">
                {(p) => <input {...p} className="field" inputMode="numeric" value={d.stock} onChange={(e) => up({ stock: e.target.value.replace(/\D/g, "").slice(0, 4) })} />}
              </Field>
            </div>
          )}
        </section>

        {formError && (
          <p role="alert" className="field-error">
            {formError}
          </p>
        )}
        <div className="flex gap-2">
          <button className="btn btn-madd flex-1 py-3.5" disabled={pending || uploading}>
            {pending ? "Enregistrement…" : product ? "Enregistrer" : "Mettre en vente"}
          </button>
          {product && (
            <button
              type="button"
              className="btn btn-ghost text-bad"
              disabled={pending}
              onClick={() => {
                if (!confirm(`Supprimer « ${product.name} » ? Cette action est définitive.`)) return;
                start(async () => {
                  const r = await deleteProduct(product.id);
                  toast(r.ok ? (r.message ?? "Supprimé.") : r.error, r.ok ? "ok" : "error");
                  if (r.ok) router.push("/vendeur");
                });
              }}
            >
              <Trash2 size={17} aria-hidden="true" /> Supprimer
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

