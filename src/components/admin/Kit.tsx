"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { wa } from "@/lib/catalog";
import type { AdminAbuse, AdminAccount, AdminPulse, AdminState, AdminStats, ReportedThread } from "@/lib/types";

export type Run = (fn: string, args: Record<string, unknown>) => Promise<void>;
export type Tab = "jour" | "traiter" | "chiffres" | "boutiques" | "comptes" | "avis" | "securite";
export type Question = { title: string; text?: string; reasons?: string[]; cta: string; max?: number; danger?: boolean };
export type Ask = (q: Question) => Promise<string | null>;
/** Tout ce que l'admin a lu, et de quoi agir. */
export type Data = { a: AdminState; m: AdminStats | null; x: AdminAbuse | null; p: AdminPulse | null; people: AdminAccount[] | null; talks: ReportedThread[]; at: number; run: Run; ask: Ask; go: (t: Tab) => void };

export const num = (n: number) => n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n > 1 ? many : one}`;

/** Une question posée dans la page : des réponses toutes prêtes, ou la sienne. */
export function useAsk(): [Ask, React.ReactNode] {
  const [q, setQ] = useState<(Question & { done: (r: string | null) => void }) | null>(null);
  const ask: Ask = (next) => new Promise((done) => setQ({ ...next, done }));
  const close = (r: string | null) => {
    q?.done(r);
    setQ(null);
  };
  return [ask, q && <AskBox key={q.title} q={q} close={close} />];
}

function AskBox({ q, close }: { q: Question; close: (r: string | null) => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const ok = text.trim().length >= 3;
  useEffect(() => box.current?.showModal(), []);
  return (
    <dialog ref={box} aria-labelledby="ask-title" onCancel={() => close(null)} onClick={(e) => e.target === box.current && close(null)} className="m-auto w-[min(30rem,calc(100%-2rem))] rounded-[18px] bg-paper p-0 text-ink backdrop:bg-[#0c1222]/60">
      <form
        className="grid gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) close(text.trim().slice(0, q.max ?? 200));
        }}
      >
        <div>
          <h2 id="ask-title" className="text-xl font-bold">
            {q.title}
          </h2>
          {q.text && <p className="mt-1 text-sm text-ink-soft">{q.text}</p>}
        </div>
        {q.reasons && (
          <div className="flex flex-wrap gap-2">
            {q.reasons.map((r) => (
              <button type="button" key={r} aria-pressed={text === r} onClick={() => setText(r)} className={`rounded-lg border px-3 py-2 text-left text-sm font-medium ${text === r ? "border-madd bg-madd text-navy" : "border-line hover:border-ink"}`}>
                {r}
              </button>
            ))}
          </div>
        )}
        <textarea className="field min-h-20" aria-label="Ta réponse" placeholder={q.reasons ? "Ou écris la tienne" : "Écris ici"} maxLength={q.max ?? 200} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => close(null)}>
            Annuler
          </button>
          <button className={`btn ${q.danger ? "bg-bad text-white" : "btn-madd"}`} disabled={!ok}>
            {q.cta}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** Demande la raison, puis suspend. */
export function Suspend({ d, id, name, label }: { d: Data; id: string; name: string; label: string }) {
  return (
    <button
      className="btn btn-sm text-bad hover:underline"
      onClick={async () => {
        const why = await d.ask({ title: `${label} : ${name}`, text: "Le vendeur verra cette raison. Ses commandes en cours s'arrêtent.", reasons: ["Le numéro WhatsApp ne répond pas", "Ce n'est pas un étudiant ou un vendeur de l'ESP", "Produits interdits sur le site", "Clients pas servis"], cta: label, danger: true });
        if (why) await d.run("admin_shop", { p_shop: id, p_status: "suspended", p_reason: why });
      }}
    >
      {label}
    </button>
  );
}

export function Block({ d, id, name }: { d: Data; id: string; name: string }) {
  return (
    <button
      className="btn btn-sm text-bad hover:underline"
      onClick={async () => {
        const why = await d.ask({ title: `Bloquer ${name} ?`, text: "Ses commandes en cours s'arrêtent, sa boutique et ses avis disparaissent.", reasons: ["Commande sans jamais venir", "Insultes ou menaces", "Faux avis", "Arnaque"], cta: "Bloquer", danger: true });
        if (why) await d.run("admin_block", { p_user: id, p_blocked: true, p_reason: why });
      }}
    >
      Bloquer
    </button>
  );
}

export function WhatsApp({ phone, text, children = "Écrire" }: { phone: string; text: string; children?: React.ReactNode }) {
  return (
    <a className="btn btn-wa btn-sm" href={wa(phone, text)} target="_blank" rel="noreferrer">
      <MessageCircle size={16} /> {children}
    </a>
  );
}

/** Une ligne à traiter : l'icône dit de quoi il s'agit, les boutons sont à droite (dessous sur téléphone). */
export function Item({ icon, title, children, actions }: { icon: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <li className="panel flex flex-wrap items-start gap-x-4 gap-y-3 p-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-madd-soft text-madd-dark">{icon}</span>
      <div className="min-w-0 flex-1 basis-56 text-sm">
        <p className="text-base font-bold">{title}</p>
        {children}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">{actions}</div>}
    </li>
  );
}

/** Tableau pour Excel en français. Un texte qui commence comme une formule reste du texte. */
export function download(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const t = typeof v === "number" ? String(v) : /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return `"${t.replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
