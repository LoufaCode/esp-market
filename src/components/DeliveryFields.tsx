"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Delivery } from "@/lib/types";
import { Field } from "./ShopForm";
import { Toggle } from "./Toggle";

const IDEAS = ["Salles de cours", "Bibliothèque", "Restaurant", "Labos", "Cité"];
const EMPTY: Delivery = { places: [], when: "", fee: 0, min: 0 };

/** « J'apporte » : le vendeur choisit où, quand et combien. Éteint, tout se passe en rendez-vous. */
export function DeliveryFields({ value, onChange }: { value: Delivery | null; onChange: (d: Delivery | null) => void }) {
  // On garde ce qui a été écrit si le vendeur éteint puis rallume.
  const [kept, setKept] = useState<Delivery>(value ?? EMPTY);
  const d = value ?? kept;
  const up = (patch: Partial<Delivery>) => {
    const next = { ...d, ...patch };
    setKept(next);
    onChange(next);
  };
  return (
    <fieldset className="rounded-[14px] border border-line p-4">
      <legend className="sr-only">Apporter les commandes</legend>
      <div className="flex items-center justify-between gap-4">
        <span>
          <span className="block font-semibold">J&apos;apporte les commandes</span>
          <span className="text-sm text-ink-soft">Facultatif. Le client peut toujours venir te voir.</span>
        </span>
        <Toggle on={!!value} onChange={(on) => onChange(on ? kept : null)} label="J'apporte les commandes" />
      </div>
      {value && (
        <div className="mt-4 grid gap-4">
          <div>
            <p className="mb-1.5 text-sm font-medium">Où tu peux aller</p>
            <ChipInput items={d.places} onChange={(places) => up({ places })} max={8} maxLength={40} placeholder="Bloc A, puis Entrée" ideas={IDEAS} label="Ajouter un endroit" />
          </div>
          <Field label="Quand tu passes (facultatif)">
            <input className="field" maxLength={80} value={d.when} onChange={(e) => up({ when: e.target.value })} placeholder="Pauses de 10 h et de 13 h" />
          </Field>
          <div className="grid grid-cols-2 items-end gap-3">
            <Field label="Frais, en FCFA">
              <input className="field" inputMode="numeric" maxLength={4} value={d.fee || ""} onChange={(e) => up({ fee: Math.min(5000, Number(e.target.value.replace(/\D/g, ""))) })} placeholder="0 : gratuit" />
            </Field>
            <Field label="À partir de, en FCFA">
              <input className="field" inputMode="numeric" maxLength={5} value={d.min || ""} onChange={(e) => up({ min: Number(e.target.value.replace(/\D/g, "")) })} placeholder="0 : toujours" />
            </Field>
          </div>
          <p className="text-sm text-ink-soft">Tu remets la commande dans une salle ou devant un bâtiment, pas dans une chambre.</p>
        </div>
      )}
    </fieldset>
  );
}

/** Petite liste : on écrit, Entrée ou virgule, c'est ajouté. */
export function ChipInput({ items, onChange, max, maxLength, placeholder, ideas = [], label }: { items: string[]; onChange: (x: string[]) => void; max: number; maxLength: number; placeholder: string; ideas?: string[]; label: string }) {
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const fresh = raw.split(",").map((x) => x.trim().replace(/\s+/g, " ").slice(0, maxLength)).filter(Boolean);
    onChange([...new Set([...items, ...fresh])].slice(0, max));
    setText("");
  };
  const left = ideas.filter((x) => !items.includes(x));
  return (
    <div>
      {items.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {items.map((x) => (
            <li key={x} className="inline-flex items-center gap-1.5 rounded-lg bg-page py-1.5 pl-3 pr-1.5 text-sm font-medium">
              {x}
              <button type="button" aria-label={`Retirer ${x}`} className="rounded p-1 hover:bg-line" onClick={() => onChange(items.filter((y) => y !== x))}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length < max && (
        <input
          className="field"
          aria-label={label}
          value={text}
          placeholder={placeholder}
          enterKeyHint="done"
          onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            add(text);
          }}
          onBlur={() => text.trim() && add(text)}
        />
      )}
      {left.length > 0 && items.length < max && (
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {left.map((x) => (
            <button type="button" key={x} className="underline underline-offset-2" onClick={() => add(x)}>
              {x}
            </button>
          ))}
        </p>
      )}
    </div>
  );
}
