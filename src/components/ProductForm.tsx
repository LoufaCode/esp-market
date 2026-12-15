"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { actions } from "@/lib/store";
import type { CategoryId, Product } from "@/lib/types";
import { Price, ProductImage } from "./ProductCard";
import { Field } from "./ShopForm";
import { Toggle } from "./Toggle";

/** Réduit la photo (900 px, JPEG) pour qu'elle reste légère. */
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export function ProductForm({ vendorId, product }: { vendorId: string; product?: Product }) {
  const router = useRouter();
  const [d, setD] = useState({
    name: product?.name ?? "",
    price: product ? String(product.price) : "",
    unit: product?.unit ?? "",
    oldPrice: product?.oldPrice ? String(product.oldPrice) : "",
    category: (product?.category ?? "manger") as CategoryId,
    image: product?.image,
    gallery: product?.gallery,
    description: product?.description ?? "",
    available: product?.available ?? true,
    until: product?.until ?? "",
    stock: product?.stock !== undefined ? String(product.stock) : "",
  });
  const up = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));
  const price = Number(d.price);
  const old = Number(d.oldPrice);
  const valid = d.name.trim() && price > 0;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) up({ image: await shrink(f), gallery: [] });
  };

  return (
    <form
      className="grid gap-4 lg:grid-cols-[340px_1fr]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        const stock = d.stock === "" ? undefined : Math.max(0, Math.round(Number(d.stock)));
        actions.saveProduct({
          id: product?.id,
          vendorId,
          name: d.name.trim(),
          price,
          unit: d.unit.trim() || undefined,
          oldPrice: old > price ? old : undefined,
          category: d.category,
          image: d.image,
          gallery: d.gallery,
          description: d.description.trim(),
          available: d.available,
          until: d.until || undefined,
          stock,
        });
        router.push("/vendeur");
      }}
    >
      {/* Photo + aperçu */}
      <div className="grid content-start gap-4 lg:sticky lg:top-36">
        <div className="rounded-2xl bg-white p-4">
          {d.image ? (
            <div className="relative">
              <ProductImage product={{ image: d.image, name: d.name }} className="aspect-square rounded-xl" />
              <label className="btn absolute bottom-3 right-3 cursor-pointer bg-white/95 text-sm shadow-lg">
                <RefreshCw size={16} /> Changer
                <input type="file" accept="image/*" className="hidden" onChange={pick} />
              </label>
            </div>
          ) : (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-page text-center transition hover:border-madd hover:bg-madd-soft">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-madd shadow-sm">
                <ImagePlus size={26} />
              </span>
              <span className="mt-3 font-semibold">Ajoute une photo</span>
              <span className="mt-1 max-w-[220px] text-sm text-ink-soft">Fond propre et bonne lumière : c&apos;est ce qui fait vendre.</span>
              <input type="file" accept="image/*" className="hidden" onChange={pick} />
            </label>
          )}
        </div>

        <div className="rounded-2xl bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Aperçu</p>
          <div className="mt-3 flex gap-3">
            <ProductImage product={{ image: d.image, name: d.name }} className="h-20 w-20 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="truncate text-sm">{d.name || "Nom du produit"}</p>
              <Price value={price || 0} className="text-lg" />
              {old > price && <p className="text-xs text-ink-soft line-through">{old.toLocaleString("fr-FR")} FCFA</p>}
              <p className={`text-xs font-medium ${d.available ? "text-ok" : "text-ink-soft"}`}>
                {d.available ? (d.until ? `Dispo jusqu'à ${d.until.replace(":", " h ")}` : "En stock") : "Bientôt de retour"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Infos */}
      <div className="grid content-start gap-4">
        <section className="grid gap-4 rounded-2xl bg-white p-5">
          <h2 className="font-semibold">Le produit</h2>
          <Field label="Nom">
            <input className="field" value={d.name} onChange={(e) => up({ name: e.target.value })} placeholder="Jus de madd 33 cl" />
          </Field>
          <Field label="Catégorie">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => up({ category: c.id })}
                  className={`rounded-xl border-[1.5px] px-3.5 py-2 text-sm font-medium transition ${
                    d.category === c.id ? "border-navy bg-navy text-white" : "border-line hover:border-ink-soft"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Description">
            <textarea className="field min-h-24" value={d.description} onChange={(e) => up({ description: e.target.value })} placeholder="Taille, goût, options…" />
          </Field>
        </section>

        <section className="grid gap-4 rounded-2xl bg-white p-5">
          <h2 className="font-semibold">Prix</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Prix">
              <Money value={d.price} onChange={(price) => up({ price })} />
            </Field>
            <Field label="Unité (facultatif)">
              <input className="field" value={d.unit} onChange={(e) => up({ unit: e.target.value })} placeholder="/ page" />
            </Field>
            <Field label="Ancien prix (promo)">
              <Money value={d.oldPrice} onChange={(oldPrice) => up({ oldPrice })} />
            </Field>
          </div>
        </section>

        <section className="grid gap-4 rounded-2xl bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Disponible</h2>
              <p className="text-sm text-ink-soft">Coupe quand tu n&apos;en as plus : les clients pourront demander à être prévenus.</p>
            </div>
            <Toggle big on={d.available} onChange={(available) => up({ available })} label="Disponible" />
          </div>
          {d.available && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Jusqu'à quelle heure (facultatif)">
                <input type="time" className="field" value={d.until} onChange={(e) => up({ until: e.target.value })} />
              </Field>
              <Field label="Quantité restante (facultatif)">
                <input className="field" inputMode="numeric" value={d.stock} onChange={(e) => up({ stock: e.target.value.replace(/\D/g, "") })} />
              </Field>
            </div>
          )}
        </section>

        <div className="flex gap-2">
          <button className="btn btn-madd flex-1 py-3.5" disabled={!valid}>
            {product ? "Enregistrer" : "Mettre en vente"}
          </button>
          {product && (
            <button
              type="button"
              className="btn btn-ghost text-bad"
              onClick={() => {
                if (confirm(`Supprimer « ${product.name} » ?`)) {
                  actions.deleteProduct(product.id);
                  router.push("/vendeur");
                }
              }}
            >
              <Trash2 size={17} /> Supprimer
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

function Money({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center rounded-[10px] border-[1.5px] border-line bg-white focus-within:border-madd">
      <input className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 outline-none" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
      <span className="pr-3.5 text-sm font-semibold text-ink-soft">FCFA</span>
    </div>
  );
}
