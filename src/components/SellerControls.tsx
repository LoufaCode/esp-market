"use client";

import { useOptimistic, useTransition } from "react";
import { Minus } from "lucide-react";
import { setAvailable, soldOne } from "@/app/actions/product";
import { setSelling } from "@/app/actions/shop";
import { Toggle } from "./Toggle";
import { toast } from "./Toast";

export function SellingToggle({ on }: { on: boolean }) {
  const [value, setValue] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <Toggle
      big
      on={value}
      label="Je vends aujourd'hui"
      onChange={(next) =>
        start(async () => {
          setValue(next);
          const r = await setSelling(next);
          toast(r.ok ? (r.message ?? "") : r.error, r.ok ? "ok" : "error");
        })
      }
    />
  );
}

export function AvailableToggle({ id, on, name }: { id: string; on: boolean; name: string }) {
  const [value, setValue] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <Toggle
      on={value}
      label={`${name} disponible`}
      onChange={(next) =>
        start(async () => {
          setValue(next);
          const r = await setAvailable(id, next);
          toast(r.ok ? (r.message ?? "") : r.error, r.ok ? "ok" : "error");
        })
      }
    />
  );
}

/** « 1 vendu » : garde le stock juste sans ouvrir le formulaire. */
export function SoldOneButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await soldOne(id);
          toast(r.ok ? (r.message ?? "") : r.error, r.ok ? "ok" : "error");
        })
      }
      className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-ink-soft hover:bg-page"
      aria-label={`1 vendu : ${name}`}
    >
      <Minus size={15} aria-hidden="true" /> 1 vendu
    </button>
  );
}
