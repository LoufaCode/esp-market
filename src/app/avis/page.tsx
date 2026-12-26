"use client";

import { Handshake, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { rpc } from "@/lib/backend";
import { ago } from "@/lib/catalog";
import { EDITOR, teamChat } from "@/lib/legal";
import { act, useStore } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { Jaay } from "@/components/Jaay";
import { WhatsAppIcon } from "@/components/icons";
import { FEEDBACK } from "@/lib/catalog";
import type { Feedback, FeedbackKind } from "@/lib/types";

export default function FeedbackPage() {
  return (
    <>
      <Reach />
      <Gate why="Tu préfères écrire sur le site ? Connecte-toi : on te répondra ici.">{() => <Box />}</Gate>
    </>
  );
}

/** Joindre l'équipe sans compte : WhatsApp, mail, et une carte à part pour les partenariats. */
function Reach() {
  if (!EDITOR.phone && !EDITOR.email) return null;
  const card = "group flex min-w-0 items-center gap-4 rounded-[18px] p-5 transition hover:-translate-y-0.5";
  const round = "grid h-12 w-12 shrink-0 place-items-center rounded-full";
  return (
    <section className="wrap max-w-2xl pt-5" aria-label="Nous joindre">
      <h1 className="display text-4xl sm:text-5xl">Parle-nous.</h1>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {EDITOR.phone && (
          <a href={teamChat("Salut ! ")} target="_blank" rel="noreferrer" className={`${card} bg-[#0f7a45] text-white`}>
            <span className={`${round} bg-white text-[#0f7a45]`}>
              <WhatsAppIcon size={28} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm">Sur WhatsApp</span>
              <span className="block whitespace-nowrap text-lg font-bold">{EDITOR.phone}</span>
            </span>
          </a>
        )}
        {EDITOR.email && (
          <a href={`mailto:${EDITOR.email}`} className={`${card} bg-page`}>
            <span className={`${round} bg-madd text-navy`}>
              <Mail size={24} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-ink-soft">Par mail</span>
              <span className="block break-words font-bold">{EDITOR.email}</span>
            </span>
          </a>
        )}
      </div>
      {EDITOR.phone && (
        <div id="partenariat" className="mt-3 flex scroll-mt-32 flex-col gap-4 rounded-[18px] bg-navy p-6 text-white sm:flex-row sm:items-center">
          <span className={`${round} bg-white/15`}>
            <Handshake size={26} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold">Un partenariat ?</h2>
            <p className="mt-1 text-white/80">Une marque, une amicale, un événement à l&apos;ESP : dis-nous ton idée.</p>
          </div>
          <a href={teamChat("Salut ! C'est pour un partenariat avec ESP Market : ")} target="_blank" rel="noreferrer" className="btn btn-madd self-start sm:self-auto">
            Proposer
          </a>
        </div>
      )}
    </section>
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
    <div className="wrap max-w-2xl pt-10">
      <div className="flex items-center gap-5">
        <Jaay pose={sent ? "bravo" : "telephone"} className="w-20 shrink-0 sm:w-24" />
        <div>
          <h2 className="text-2xl font-bold sm:text-3xl">{sent ? "Merci, c'est bien reçu." : "Écris-nous ici"}</h2>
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
