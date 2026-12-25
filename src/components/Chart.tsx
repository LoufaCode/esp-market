"use client";

import { useState } from "react";

const date = (d: string, long = false) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: long ? "long" : "short", weekday: long ? "long" : undefined });
const num = (n: number) => n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ");
/** Graduation ronde au-dessus du maximum : 1, 2, 5, 10, 20… */
const ceil = (n: number) => {
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((x) => x >= n)!;
};

/** Une mesure, jour par jour. Survole ou touche un jour pour son chiffre. */
export function DayBars({ title, days, unit = "" }: { title: string; days: { day: string; value: number }[]; unit?: string }) {
  const [on, setOn] = useState<number | null>(null);
  const total = days.reduce((n, d) => n + d.value, 0);
  const top = ceil(Math.max(0, ...days.map((d) => d.value)));
  const shown = on === null ? null : days[on];
  return (
    <figure className="panel min-w-0 p-4">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="shrink-0 text-right text-sm text-ink-soft">{shown ? date(shown.day, true) : `${days.length} jours`}</span>
      </figcaption>
      <p className="text-2xl font-bold">
        {num(shown ? shown.value : total)}
        {unit && <span className="ml-1 text-sm font-semibold">{unit}</span>}
      </p>
      <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-2 text-[11px] text-ink-soft" aria-hidden="true">
        <div className="flex h-28 flex-col justify-between text-right leading-none">
          <span>{num(top)}</span>
          <span>{num(top / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative flex h-28 items-end border-b border-ink-soft/50" onPointerLeave={() => setOn(null)}>
          <span className="absolute inset-x-0 top-0 border-t border-line" />
          <span className="absolute inset-x-0 top-1/2 border-t border-line" />
          {days.map((d, i) => (
            <span key={d.day} className="relative flex h-full flex-1 items-end px-px" onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)}>
              <span className={`w-full rounded-t-[3px] ${on === i ? "bg-navy" : "bg-[#e85a0c]"}`} style={{ height: d.value ? `max(3px, ${(d.value / top) * 100}%)` : 0 }} />
            </span>
          ))}
        </div>
        <span />
        <div className="mt-1 flex justify-between">
          {[0, Math.round(days.length / 3), Math.round((days.length * 2) / 3), days.length - 1].map((i) => days[i] && <span key={i}>{date(days[i].day)}</span>)}
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-ink-soft">Voir le tableau</summary>
        <table className="mt-2 w-full">
          <tbody>
            {days.filter((d) => d.value).reverse().map((d) => (
              <tr key={d.day} className="border-t border-line">
                <td className="py-1">{date(d.day, true)}</td>
                <td className="text-right font-semibold">{num(d.value)}</td>
              </tr>
            ))}
            {!total && (
              <tr>
                <td>Rien sur ces {days.length} jours.</td>
              </tr>
            )}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** À quelle heure on commande. La plus forte est en bleu nuit. */
export function HourBars({ hours }: { hours: number[] }) {
  const total = hours.reduce((n, x) => n + x, 0);
  const top = Math.max(1, ...hours);
  const best = hours.indexOf(Math.max(...hours));
  return (
    <figure className="panel min-w-0 p-4">
      <figcaption className="font-semibold">Heures des commandes</figcaption>
      <p className="mt-1 text-sm text-ink-soft">{total >= 5 ? `Surtout vers ${best} h : c'est le moment de publier dans les groupes.` : "Il faut au moins cinq commandes pour voir une habitude."}</p>
      <div className="mt-3 flex h-28 items-end border-b border-ink-soft/50">
        {hours.map((n, h) => (
          <span key={h} className="flex h-full flex-1 items-end px-px" title={`${h} h : ${num(n)}`}>
            <span className={`w-full rounded-t-[3px] ${h === best && total >= 5 ? "bg-select" : "bg-[#e85a0c]"}`} style={{ height: n ? `max(3px, ${(n / top) * 100}%)` : 0 }} />
          </span>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-[11px] text-ink-soft" aria-hidden="true">
        {["0 h", "6 h", "12 h", "18 h", "23 h"].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </p>
    </figure>
  );
}

/** Classement : la longueur compare, le chiffre est écrit. */
export function Ranking({ title, items, empty = "Pas encore de vente." }: { title: string; items: { name: string; n: number; note?: string }[]; empty?: string }) {
  const top = Math.max(1, ...items.map((i) => i.n));
  return (
    <section className="panel min-w-0 p-4">
      <h3 className="font-semibold">{title}</h3>
      {!items.length && <p className="mt-2 text-sm text-ink-soft">{empty}</p>}
      <ul className="mt-3 grid gap-3 text-sm">
        {items.map((i) => (
          <li key={i.name}>
            <span className="flex justify-between gap-3">
              <span className="truncate">{i.name}</span>
              <span className="shrink-0">
                <b>{num(i.n)}</b>
                {i.note && <span className="ml-2 text-ink-soft">{i.note}</span>}
              </span>
            </span>
            <span className="mt-1 block h-2 rounded-r-[4px] bg-[#e85a0c]" style={{ width: `${(i.n / top) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}
