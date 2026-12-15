"use client";

import { useState } from "react";
import { actions } from "@/lib/store";

/** Ce que les gens cherchent et que personne ne vend encore. */
export function WishBox({ initial = "" }: { initial?: string }) {
  const [text, setText] = useState(initial);
  const [sent, setSent] = useState(false);
  if (sent) return <p className="text-sm text-ok">C&apos;est noté. Les vendeurs le verront.</p>;
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        actions.wish(text);
        setSent(true);
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ce que tu cherches"
        className="field min-w-0 flex-1"
        aria-label="Ce que tu cherches"
      />
      <button className="btn btn-madd" disabled={!text.trim()}>
        Envoyer
      </button>
    </form>
  );
}
