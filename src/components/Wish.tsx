"use client";

import { useState } from "react";
import { act, logged } from "@/lib/store";

/** Ce qui manque sur le campus : la demande s'affiche dans l'espace des vendeurs. */
export function WishBox() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState("");
  const t = text.trim();
  return (
    <section className="rise mt-12 grid items-center gap-5 rounded-[18px] bg-madd-soft p-6 sm:p-9 lg:grid-cols-2 lg:gap-12">
      <div>
        <h2 className="text-2xl font-bold sm:text-3xl">Il te manque quoi sur le campus ?</h2>
        <p className="mt-2 max-w-md">Écris-le. Les vendeurs voient les demandes et savent quoi proposer.</p>
      </div>
      <div>
        <form
          className="flex flex-col gap-2.5 sm:flex-row"
          onSubmit={async (e) => {
            e.preventDefault();
            if (t.length < 2 || !(await logged()) || !(await act("add_wish", { p_text: t }))) return;
            setSent(t);
            setText("");
          }}
        >
          <input className="field flex-1" aria-label="Ce que tu cherches" maxLength={60} required minLength={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Blouse de labo taille M" />
          <button className="btn btn-navy">Demander</button>
        </form>
        <p role="status" className="mt-2 min-h-5 text-sm font-medium text-ok">
          {sent && `C'est noté : « ${sent} ».`}
        </p>
      </div>
    </section>
  );
}
