"use client";

import { useEffect, useState } from "react";
import { formatPhone } from "@/lib/catalog";
import { rpc } from "@/lib/backend";
import { act } from "@/lib/store";
import { WhatsAppIcon } from "@/components/icons";
import { Toggle } from "@/components/Toggle";

/** Le vendeur choisit de recevoir ses commandes sur WhatsApp. Invisible tant que le bot est éteint. */
export function WhatsAppAlerts({ phone }: { phone: string }) {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    rpc<boolean | null>("my_whatsapp").then(setOn, () => {});
  }, []);
  if (on === null) return null;
  return (
    <div className="panel mt-3 flex items-center gap-3 p-4">
      <WhatsAppIcon size={26} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Mes commandes sur WhatsApp</span>
        <span className="text-sm text-ink-soft">{on ? `ESP Market t'écrit au ${formatPhone(phone)} à chaque commande.` : `Reçois un message au ${formatPhone(phone)} à chaque commande.`}</span>
      </span>
      <Toggle
        on={on}
        label="Recevoir mes commandes sur WhatsApp"
        onChange={async (next) => {
          setOn(next);
          if ((await act("set_whatsapp", { p_on: next }, next ? "C'est noté, on t'écrira sur WhatsApp." : "On ne t'écrira plus sur WhatsApp.")) === undefined) setOn(!next);
        }}
      />
    </div>
  );
}
