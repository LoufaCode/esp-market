"use client";

import { useEffect, useState } from "react";
import { DayBars, Ranking } from "@/components/Chart";
import { SellerGate } from "@/components/SellerGate";
import { rpc } from "@/lib/backend";
import type { ShopStats } from "@/lib/types";

export default function ShopStatsPage() {
  return <SellerGate title="Mes chiffres">{() => <Stats />}</SellerGate>;
}

function Stats() {
  const [s, setS] = useState<ShopStats | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    rpc<ShopStats>("shop_stats").then(setS, () => setBad(true));
  }, []);
  if (bad) return <p>Tes chiffres n&apos;ont pas pu être lus. Recharge la page.</p>;
  if (!s) return <div className="min-h-[60vh]" />;
  const of = (k: "views" | "orders" | "revenue") => s.days.map((d) => ({ day: d.day, value: d[k] }));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <DayBars title="Vendu et remis" days={of("revenue")} unit="FCFA" />
      <DayBars title="Commandes" days={of("orders")} />
      <DayBars title="Vues de tes produits" days={of("views")} />
      <div className="grid content-start gap-4">
        <Ranking title="Ce qui part le plus" items={s.top} />
        <p className="panel p-4">
          <span className="block text-2xl font-bold">{s.again}</span>
          client{s.again > 1 ? "s" : ""} qui {s.again > 1 ? "ont" : "a"} commandé plusieurs fois chez toi.
        </p>
      </div>
    </div>
  );
}
