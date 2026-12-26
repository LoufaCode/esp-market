"use client";

import { useCallback, useEffect, useState } from "react";
import { ChartColumn, House, ListTodo, MessageSquareText, RefreshCw, ShieldCheck, Store, Users } from "lucide-react";
import { rpc } from "@/lib/backend";
import { act, useStore } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { type Data, type Tab, useAsk } from "@/components/admin/Kit";
import { Accounts } from "@/components/admin/Accounts";
import { Numbers } from "@/components/admin/Numbers";
import { Safety } from "@/components/admin/Safety";
import { Shops } from "@/components/admin/Shops";
import { Today } from "@/components/admin/Today";
import { Todo } from "@/components/admin/Todo";
import { Voices } from "@/components/admin/Voices";
import type { AdminAbuse, AdminAccount, AdminPulse, AdminState, AdminStats, ReportedThread } from "@/lib/types";

export default function AdminPage() {
  return <Gate why="Connecte-toi avec le compte administrateur.">{(u) => (u.admin ? <Admin name={u.name} /> : <p className="wrap py-16 text-center">Cette page est réservée à l&apos;administration.</p>)}</Gate>;
}

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "jour", label: "Aujourd'hui", icon: <House size={20} /> },
  { id: "traiter", label: "À traiter", icon: <ListTodo size={20} /> },
  { id: "chiffres", label: "Chiffres", icon: <ChartColumn size={20} /> },
  { id: "boutiques", label: "Boutiques", icon: <Store size={20} /> },
  { id: "comptes", label: "Comptes", icon: <Users size={20} /> },
  { id: "avis", label: "Avis", icon: <MessageSquareText size={20} /> },
  { id: "securite", label: "Sécurité", icon: <ShieldCheck size={20} /> },
];

function Admin({ name }: { name: string }) {
  const { at, wishes } = useStore();
  const [a, setA] = useState<AdminState | null>(null);
  const [m, setM] = useState<AdminStats | null>(null);
  const [x, setX] = useState<AdminAbuse | null>(null);
  const [p, setP] = useState<AdminPulse | null>(null);
  const [people, setPeople] = useState<AdminAccount[] | null>(null);
  const [talks, setTalks] = useState<ReportedThread[]>([]);
  const [tab, setTab] = useState<Tab>("jour");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ask, box] = useAsk();
  const load = useCallback(
    () =>
      Promise.all([
        rpc<AdminState>("admin_state").then((r) => {
          setA(r);
          setFailed(false);
        }, () => setFailed(true)),
        rpc<AdminStats>("admin_stats").then(setM, () => {}),
        rpc<AdminAbuse>("admin_abuse").then(setX, () => {}),
        rpc<AdminPulse>("admin_pulse").then(setP, () => {}),
        rpc<AdminAccount[]>("admin_accounts").then(setPeople, () => {}),
        rpc<ReportedThread[]>("admin_threads").then(setTalks, () => {}),
      ]),
    [],
  );
  useEffect(() => {
    void load();
    // L'onglet est dans l'adresse : recharger la page ne ramène pas au début.
    const read = () => {
      const h = window.location.hash.slice(1);
      setTab(TABS.find((t) => t.id === h)?.id ?? "jour");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [load]);
  if (!a)
    return (
      <div className="wrap min-h-[70vh] py-16 text-center">
        {failed && (
          <>
            <p>L&apos;administration n&apos;a pas pu être lue.</p>
            <button className="btn btn-madd mt-4" onClick={() => void load()}>
              Réessayer
            </button>
          </>
        )}
      </div>
    );

  const go = (t: Tab) => {
    window.location.hash = t;
    window.scrollTo({ top: 0 });
  };
  const run = async (fn: string, args: Record<string, unknown>) => {
    await act(fn, args);
    await load();
  };
  const d: Data = { a, m, x, p, people, talks, at, run, ask, go };
  const todo = a.shops.filter((s) => s.status === "pending").length + a.shops.filter((s) => s.change).length + a.reports.length + (x?.reviews.filter((r) => r.reported).length ?? 0) + (x?.buyers.length ?? 0) + talks.length;
  const counts: Partial<Record<Tab, number>> = { traiter: todo, avis: m?.feedback.filter((f) => f.open).length ?? 0 };

  return (
    <div className="wrap grid gap-6 pt-5 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Administration" className="grid grid-cols-4 gap-1.5 lg:sticky lg:top-28 lg:flex lg:flex-col lg:gap-1 lg:self-start lg:rounded-[18px] lg:bg-navy lg:p-3">
        <p className="display hidden px-3 pb-3 pt-2 text-2xl text-white lg:block">Admin</p>
        {TABS.map((t) => {
          const n = counts[t.id] ?? 0;
          return (
            <a
              key={t.id}
              href={`#${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-xs min-[400px]:text-sm font-semibold lg:flex-row lg:gap-3 lg:px-3 lg:text-base ${tab === t.id ? "bg-madd text-navy" : "bg-page hover:bg-line lg:bg-transparent lg:text-white lg:hover:bg-white/10"}`}
            >
              {t.icon} {t.label}
              {n > 0 && (
                <span className={`absolute right-2 top-1.5 rounded-md px-1.5 text-sm lg:static lg:ml-auto ${tab === t.id ? "bg-navy text-white" : "bg-[#ffc21a] text-[#0f1a3c]"}`}>
                  {n}
                  <span className="sr-only"> en attente</span>
                </span>
              )}
            </a>
          );
        })}
      </nav>
      <div className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="display text-3xl sm:text-4xl">{tab === "jour" ? `Salut ${name.split(" ")[0] || "chef"}` : TABS.find((t) => t.id === tab)!.label}</h1>
          <button
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await load();
              setBusy(false);
            }}
          >
            <RefreshCw size={16} /> {busy ? "Un instant…" : "Actualiser"}
          </button>
        </div>
        {tab === "jour" && <Today d={d} todo={todo} wishes={wishes} />}
        {tab === "traiter" && <Todo d={d} todo={todo} />}
        {tab === "chiffres" && <Numbers d={d} />}
        {tab === "boutiques" && <Shops d={d} />}
        {tab === "comptes" && <Accounts d={d} />}
        {tab === "avis" && <Voices d={d} />}
        {tab === "securite" && <Safety d={d} />}
      </div>
      {box}
    </div>
  );
}
