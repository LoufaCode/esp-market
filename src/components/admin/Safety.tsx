"use client";

import { formatPhone, ago } from "@/lib/catalog";
import { type Data, num, plural } from "./Kit";

const MB = 1024 * 1024;

export function Safety({ d }: { d: Data }) {
  const { a, x, p, at } = d;
  const gauges = p && [
    { label: "Photos", used: p.photos.bytes / MB, max: 1024, note: plural(p.photos.n, "photo") },
    { label: "Base de données", used: p.database / MB, max: 500, note: "comptes, commandes, messages" },
  ];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {gauges && (
        <section className="panel p-5">
          <h2 className="text-xl font-bold">Place utilisée chez Supabase</h2>
          <p className="text-sm text-ink-soft">Limites de l&apos;offre gratuite.</p>
          <ul className="mt-4 grid gap-4">
            {gauges.map((g) => {
              const part = Math.min(1, g.used / g.max);
              return (
                <li key={g.label}>
                  <p className="flex justify-between gap-3">
                    <b>{g.label}</b>
                    <span className="text-sm">
                      {num(Math.round(g.used * 10) / 10)} Mo sur {num(g.max)}
                    </span>
                  </p>
                  <span className="mt-1.5 block h-3 overflow-hidden rounded-[4px] bg-page">
                    <span className={`block h-full rounded-r-[4px] ${part > 0.8 ? "bg-bad" : "bg-madd"}`} style={{ width: `max(4px, ${part * 100}%)` }} />
                  </span>
                  <p className="mt-1 text-sm text-ink-soft">
                    {g.note}
                    {part > 0.8 && ". Bientôt plein : fais de la place ou change d'offre."}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {p && (
        <section className="panel p-5">
          <h2 className="text-xl font-bold">Un numéro, plusieurs comptes</h2>
          <p className="text-sm text-ink-soft">Deux amis qui partagent un téléphone, ou quelqu&apos;un qui triche. À toi de voir.</p>
          {p.twins.length ? (
            <ul className="mt-3 divide-y divide-line">
              {p.twins.map((t) => (
                <li key={t.phone} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                  <b>{formatPhone(t.phone)}</b>
                  <span className="break-words">{t.names.join(", ")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3">Rien de suspect.</p>
          )}
        </section>
      )}
      <section className="panel p-5">
        <h2 className="text-xl font-bold">Comptes bloqués</h2>
        {x?.blocked.length ? (
          <ul className="mt-2 divide-y divide-line">
            {x.blocked.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <b>{b.name}</b> {b.phone && formatPhone(b.phone)}
                </span>
                <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_block", { p_user: b.id, p_blocked: false })}>
                  Débloquer
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-ink-soft">Personne.</p>
        )}
        <h2 className="mt-6 text-xl font-bold">Produits masqués</h2>
        {a.hidden.length ? (
          <ul className="mt-2 divide-y divide-line">
            {a.hidden.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 break-words">
                  <b>{h.name}</b>, {h.shopName}
                  <span className="block text-sm text-ink-soft">{h.reason}</span>
                </span>
                <button className="btn btn-ghost btn-sm" onClick={() => d.run("admin_product", { p_product: h.id, p_hidden: false })}>
                  Remettre
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-ink-soft">Aucun.</p>
        )}
      </section>
      <section className="panel p-5">
        <h2 className="text-xl font-bold">Ce que l&apos;admin a fait</h2>
        <p className="text-sm text-ink-soft">Si tu vois une action que tu n&apos;as pas faite, change le mot de passe de ton compte Google.</p>
        <ul className="mt-3 grid gap-2.5 text-sm">
          {a.log.map((l) => (
            <li key={l.id} className="flex justify-between gap-4">
              <span className="min-w-0 break-words">
                <b>{l.action}</b> {/^[0-9a-f-]{36}$/.test(l.target) ? "" : l.target}
              </span>
              <span className="shrink-0 text-ink-soft">{ago(l.createdAt, at)}</span>
            </li>
          ))}
          {!a.log.length && <li className="text-ink-soft">Rien pour l&apos;instant.</li>}
        </ul>
      </section>
    </div>
  );
}
