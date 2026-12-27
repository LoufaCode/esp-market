"use client";

import { useEffect, useState } from "react";
import { usePath } from "@/lib/path";
import { WhatsAppIcon } from "./icons";

/** Le groupe WhatsApp, toujours sous le pouce : il se présente quelques secondes, puis devient une pastille. */
export function GroupButton() {
  const path = usePath();
  const [top, setTop] = useState(true);
  const [small, setSmall] = useState(false);
  const [end, setEnd] = useState(false);
  const on = path === "/" || path === "/aide";
  useEffect(() => {
    if (!on) return;
    const read = () => setTop(window.scrollY < 320);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [on]);
  useEffect(() => {
    if (!on || (top && path === "/")) return;
    const t = setTimeout(() => setSmall(true), 6000);
    return () => clearTimeout(t);
  }, [on, top, path]);
  // Le pied de page a déjà ce lien : la pastille n'y recouvre rien.
  useEffect(() => {
    const foot = document.querySelector("footer");
    if (!on || !foot) return;
    const o = new IntersectionObserver(([e]) => setEnd(e.isIntersecting));
    o.observe(foot);
    return () => o.disconnect();
  }, [on]);
  if (!on) return null;
  return (
    <a href="/whatsapp" target="_blank" rel="noreferrer" aria-label="Rejoins le groupe WhatsApp" className={`group-wa ${small ? "is-small" : ""} ${end || (top && path === "/") ? "is-waiting" : ""}`}>
      <span className="group-wa-icon">
        <WhatsAppIcon size={34} />
      </span>
      <span className="group-wa-text">
        <span>Rejoins le groupe</span>
      </span>
    </a>
  );
}
