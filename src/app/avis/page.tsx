"use client";

import { useEffect, useState } from "react";
import { rpc } from "@/lib/backend";
import { ago } from "@/lib/catalog";
import { act, useStore } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { Jaay } from "@/components/Jaay";
import { Goods } from "@/components/Marque";
import { FEEDBACK } from "@/lib/catalog";
import type { Feedback, FeedbackKind } from "@/lib/types";

export default function FeedbackPage() {
  return (
    <>
      <Gate why="Connecte-toi pour nous écrire : on te répondra sur le site.">{() => <Box />}</Gate>
      <div className="wrap max-w-5xl">
        <Goods />
      </div>
    </>
  );
}

function Box() {
  const { at } = useStore();
  const [kind, setKind] = useState<FeedbackKind>("idee");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [mine, setMine] = useState<Feedback[]>([]);
  const load = () => rpc<Feedback[]>("my_feedback").then(setMine, () => {});
  useEffect(() => {
    void load();
  }, []);
  return (
    <div className="wrap max-w-2xl pt-5">
      <div className="flex items-center gap-5">
        <Jaay pose={sent ? "bravo" : "telephone"} className="w-20 shrink-0 sm:w-24" />
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{sent ? "Merci, c'est bien reçu." : "Écris-nous"}</h1>
          <p className="mt-1 text-ink-soft">{sent ? "Si on te répond, tu le verras ici et dans tes notifications." : "Une question, un souci, une idée : on lit tout, et on te répond ici."}</p>
        </div>
      </div>
      <form
        className="mt-6 grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await act("send_feedback", { p_kind: kind, p_text: text });
          setBusy(false);
          if (!ok) return;
          setSent(true);
          setText("");
          void load();
        }}
      >
        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="sr-only">Type d&apos;avis</legend>
          {(Object.keys(FEEDBACK) as FeedbackKind[]).map((k) => (
            <label key={k} className={`cursor-pointer rounded-[10px] border-2 px-2 py-3 text-center text-sm font-semibold focus-within:outline-2 ${kind === k ? "border-select bg-page" : "border-line"}`}>
              <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
              {FEEDBACK[k].label}
            </label>
          ))}
        </fieldset>
        <textarea className="field min-h-32" required minLength={3} maxLength={1000} aria-label="Ton message" value={text} onChange={(e) => setText(e.target.value)} placeholder={FEEDBACK[kind].hint} />
        <button className="btn btn-madd py-3.5" disabled={busy || text.trim().length < 3}>
          {busy ? "Envoi…" : "Envoyer"}
        </button>
        <p className="text-sm text-ink-soft">Un problème avec une commande ou un vendeur ? Signale-le plutôt depuis sa page.</p>
      </form>
      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold">Tes messages</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {mine.map((f) => (
              <li key={f.id} className="py-4">
                <p className="text-ink-soft">
                  {FEEDBACK[f.kind].label}, {ago(f.createdAt, at)}
                </p>
                <p className="mt-1 whitespace-pre-line break-words">{f.text}</p>
                {f.reply && <p className="mt-2 whitespace-pre-line rounded-[10px] bg-madd-soft p-3"><b>Réponse :</b> {f.reply}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
