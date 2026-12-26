"use client";

import { useEffect, useState } from "react";
import { usePath } from "@/lib/path";
import { WhatsAppIcon } from "./icons";

/** Le groupe WhatsApp, toujours sous le pouce : il se présente quelques secondes, puis devient une pastille. */
export function GroupButton() {
  const path = usePath();
  const [top, setTop] = useState(true);
  const [small, setSmall] = useState(false);
  const on = path === "/" || path === "/aide";
  useEffect(() => {
    if (!on) return;
    const read = () => setTop(window.scrollY < 320);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [on]);
  useEffect(() => {
    if (!on || (top && window.innerWidth < 640)) return;
    const t = setTimeout(() => setSmall(true), 6000);
    return () => clearTimeout(t);
  }, [on, top]);
  if (!on) return null;
  return (
    <a href="/whatsapp" target="_blank" rel="noreferrer" aria-label="Rejoindre notre groupe WhatsApp" className={`group-wa ${small ? "is-small" : ""} ${top && path === "/" ? "is-waiting" : ""}`}>
      <span className="group-wa-icon">
        <WhatsAppIcon size={34} />
      </span>
      <span className="group-wa-text">
        <span>Rejoins le groupe</span>
      </span>
    </a>
  );
}
