"use client";

import Link from "next/link";
import { Clock, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, isLive, normalize, priceLabel } from "@/lib/catalog";
import { readRecent, saveRecent, search } from "@/lib/search";
import { useStore } from "@/lib/store";
import { ProductImage, ShopLogo } from "./ProductCard";

/** La recherche : elle propose dès qu'on touche la barre, et répond pendant qu'on écrit. */
export function SearchBar({ initial = "" }: { initial?: string }) {
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const quiet = useRef(false);
  const router = useRouter();
  const s = useStore();

  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [open]);

  const text = q.trim();
  const live = s.products.filter((p) => isLive(p, s.vendors.find((v) => v.id === p.vendorId)));
  const found = text.length > 1 ? search({ ...s, products: live }, text) : [];
  const word = normalize(text);
  const cats = CATEGORIES.map((c) => ({ ...c, n: (text ? found : live).filter((p) => p.category === c.id).length })).filter((c) => c.n);
  const shops = text.length > 1 ? s.vendors.filter((v) => normalize(v.shopName).includes(word)).slice(0, 2) : [];

  const show = () => {
    if (quiet.current) return;
    setRecent(readRecent());
    setOpen(true);
  };
  const go = (href: string, keep?: string) => {
    if (keep) saveRecent(keep);
    setOpen(false);
    input.current?.blur();
    router.push(href);
  };
  const url = (x: string) => `/recherche?q=${encodeURIComponent(x)}`;
  /** Flèches haut et bas : on passe d'une proposition à l'autre. */
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      // On revient dans la barre, sans rouvrir la liste.
      quiet.current = true;
      input.current?.focus();
      quiet.current = false;
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    if (!open) {
      e.preventDefault();
      return show();
    }
    const list = [input.current!, ...(box.current?.querySelectorAll<HTMLElement>("[data-item]") ?? [])];
    const i = list.indexOf(document.activeElement as HTMLInputElement);
    e.preventDefault();
    list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
  };
  const line = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] hover:bg-page focus-visible:bg-page";
  const head = "px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-ink-soft";

  return (
    <div ref={box} className="relative" onKeyDown={keys} onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (text) go(url(text), text);
        }}
        className="flex h-11 w-full overflow-hidden rounded-[10px] bg-page ring-select focus-within:ring-2"
      >
        <input
          ref={input}
          value={q}
          onFocus={show}
          onClick={show}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Crêpes, stickers, chaussures…"
          aria-label="Chercher un produit ou une boutique"
          aria-describedby="aide-recherche"
          className="min-w-0 flex-1 bg-transparent pl-4 pr-2 text-[15px] outline-none"
        />
        <span id="aide-recherche" className="sr-only">
          Les propositions s&apos;affichent dessous. Flèche du bas pour y aller, Échap pour fermer.
        </span>
        <span role="status" className="sr-only">
          {open && text.length > 1 ? `${found.length} produit${found.length > 1 ? "s" : ""} pour « ${text} »` : ""}
        </span>
        {q && (
          <button
            type="button"
            aria-label="Effacer"
            className="grid w-11 shrink-0 place-items-center text-ink-soft hover:text-ink"
            onClick={() => {
              setQ("");
              input.current?.focus();
            }}
          >
            <X size={18} />
          </button>
        )}
        <button type="submit" aria-label="Rechercher" className="flex min-w-13 shrink-0 items-center justify-center gap-2 bg-madd px-3.5 font-semibold text-navy hover:bg-[#ff8138]">
          <Search size={20} strokeWidth={2.5} />
          <span className="hidden lg:inline">Rechercher</span>
        </button>
      </form>

      {open && (
        <div id="propositions" role="group" aria-label="Propositions" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-paper p-2 text-ink shadow-xl">
          {!text && recent.length > 0 && (
            <>
              <div className="flex items-center justify-between">
                <p className={head}>Tes dernières recherches</p>
                <button
                  type="button"
                  className="min-h-11 px-3 text-sm underline"
                  onClick={() => {
                    saveRecent(null);
                    setRecent([]);
                  }}
                >
                  Effacer
                </button>
              </div>
              {recent.map((r) => (
                <button key={r} type="button" data-item className={line} onClick={() => go(url(r), r)}>
                  <Clock size={17} className="shrink-0 text-ink-soft" /> <span className="truncate">{r}</span>
                </button>
              ))}
            </>
          )}
          {found.slice(0, 5).map((p) => (
            <Link key={p.id} href={`/p/${p.id}`} data-item className={line} onClick={() => go(`/p/${p.id}`, text)}>
              <ProductImage src={p.images[0]} tiny className="h-11 w-11 shrink-0 rounded-lg" />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              <span className="shrink-0 text-sm font-bold">{priceLabel(p)}</span>
            </Link>
          ))}
          {shops.map((v) => (
            <Link key={v.id} href={`/v/${v.slug}`} data-item className={line} onClick={() => setOpen(false)}>
              <ShopLogo vendor={v} size={44} />
              <span className="min-w-0 flex-1 truncate font-semibold">{v.shopName}</span>
              <span className="shrink-0 text-sm text-ink-soft">Boutique</span>
            </Link>
          ))}
          {cats.length > 0 && (
            <>
              <p className={head}>{text ? "Dans la catégorie" : "Catégories"}</p>
              <div className="flex flex-wrap gap-2 px-3 pb-2 pt-1">
                {cats.map((c) => (
                  <button key={c.id} type="button" data-item className="min-h-11 rounded-full border border-line px-3.5 text-sm font-medium hover:border-ink" onClick={() => go(text ? `${url(text)}&cat=${c.id}` : `/recherche?cat=${c.id}`, text)}>
                    {c.label} <span className="text-ink-soft">{c.n}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {text.length > 1 && (
            <button type="button" data-item className={`${line} font-semibold`} onClick={() => go(url(text), text)}>
              <Search size={17} className="shrink-0" />
              <span className="truncate">{found.length ? `Voir ${found.length > 1 ? `les ${found.length} résultats` : "le résultat"} pour « ${text} »` : `Demander « ${text} » aux vendeurs`}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
