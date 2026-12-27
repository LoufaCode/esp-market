import { Banknote } from "lucide-react";
import type { Pay } from "@/lib/types";

export const PAYS: { id: Pay; label: string; logo?: string }[] = [
  { id: "wave", label: "Wave", logo: "/paiement/wave.webp" },
  { id: "om", label: "Orange Money", logo: "/paiement/orange-money.webp" },
  { id: "especes", label: "Espèces" },
];

function PayMark({ logo, size }: { logo?: string; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (logo) return <img src={logo} alt="" width={size} height={size} className="shrink-0 rounded-[24%]" />;
  return (
    <span className="grid shrink-0 place-items-center rounded-[24%] bg-[#1f8a4c] text-white" style={{ width: size, height: size }} aria-hidden="true">
      <Banknote size={size * 0.62} />
    </span>
  );
}

/** Ce que la boutique accepte, avec les vrais logos. */
export function PayList({ pay, size = 28, className = "" }: { pay?: Pay[]; size?: number; className?: string }) {
  const list = PAYS.filter((x) => pay?.includes(x.id));
  if (!list.length) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold ${className}`} aria-label="Moyens de paiement acceptés">
      {list.map((x) => (
        <li key={x.id} className="inline-flex items-center gap-2">
          <PayMark logo={x.logo} size={size} />
          {x.label}
        </li>
      ))}
    </ul>
  );
}

/** Le vendeur touche ce qu'il accepte. */
export function PayPicker({ value, onChange }: { value: Pay[]; onChange: (p: Pay[]) => void }) {
  return (
    <div className="relative grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
      {PAYS.map((x) => {
        const on = value.includes(x.id);
        return (
          <label
            key={x.id}
            className={`flex min-w-0 cursor-pointer flex-col text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 items-center gap-2 rounded-[14px] border-2 p-3 text-sm font-semibold ${on ? "border-madd bg-madd-soft" : "border-line text-ink-soft"}`}
          >
            <input type="checkbox" className="sr-only" checked={on} onChange={() => onChange(on ? value.filter((y) => y !== x.id) : [...value, x.id])} />
            <PayMark logo={x.logo} size={40} />
            {x.label}
          </label>
        );
      })}
    </div>
  );
}
