"use client";

import { useState } from "react";
import { renderSVG } from "uqr";
import { Jaay } from "@/components/Jaay";
import { Logo } from "@/components/Logo";
import { ShopLogo } from "@/components/ProductCard";
import { SellerGate } from "@/components/SellerGate";
import type { MyShop } from "@/lib/types";

export default function PosterPage() {
  return (
    <SellerGate title="Affiche et autocollants">
      {(me) => (me.status === "active" ? <Print shop={me} /> : <p>Ton affiche sera prête dès que ta boutique sera validée.</p>)}
    </SellerGate>
  );
}

/** Feuille A4 à imprimer : une affiche, ou douze autocollants à découper. */
function Print({ shop: v }: { shop: MyShop }) {
  const [kind, setKind] = useState<"affiche" | "autocollants">("affiche");
  const url = `${window.location.origin}/v/${v.slug}`;
  const svg = renderSVG(url, { ecc: "M", border: 1 });
  const qr = <span className="block [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={`QR code de ${v.shopName}`} dangerouslySetInnerHTML={{ __html: svg }} />;
  return (
    <div>
      <div className="no-print flex flex-wrap items-center gap-3">
        {(["affiche", "autocollants"] as const).map((k) => (
          <button key={k} className={`btn ${kind === k ? "btn-navy" : "btn-ghost"}`} aria-pressed={kind === k} onClick={() => setKind(k)}>
            {k === "affiche" ? "Affiche A4" : "12 autocollants"}
          </button>
        ))}
        <button className="btn btn-madd" onClick={() => window.print()}>
          Imprimer ou enregistrer en PDF
        </button>
        <p className="w-full text-sm text-ink-soft">Le QR code ouvre ta boutique. Colle-le sur tes sachets et là où tu vends.</p>
      </div>
      <div role="region" aria-label="Aperçu à imprimer" tabIndex={0} className="mt-5 overflow-x-auto">
        <div className="sheet-a4 mx-auto bg-white text-navy">
          {kind === "affiche" ? (
            <div className="flex h-full flex-col items-center justify-between p-[14mm] text-center">
              <span style={{ zoom: 2.2 }}>
                <Logo />
              </span>
              <div>
                <p className="display break-words text-[15mm] leading-[1.05]">{v.shopName}</p>
                {v.bio && <p className="mx-auto mt-[4mm] max-w-[150mm] text-[6mm] leading-snug">{v.bio}</p>}
              </div>
              <div className="flex items-end justify-center gap-[10mm]">
                <span className="block w-[88mm] rounded-[6mm] border-[1.6mm] border-madd p-[4mm]">{qr}</span>
                <Jaay pose="sac" className="w-[52mm]" />
              </div>
              <div>
                <p className="display text-[10mm]">Scanne et commande</p>
                <p className="mt-[2mm] text-[5.5mm]">{v.delivery ? "On te l'apporte, ou tu viens chercher." : "Tu paies directement le vendeur."}</p>
              </div>
            </div>
          ) : (
            <ul className="grid h-full grid-cols-3 grid-rows-4 p-[8mm]">
              {Array.from({ length: 12 }, (_, i) => (
                <li key={i} className="flex flex-col items-center justify-center gap-[1.5mm] border border-dashed border-[#c9cdd6] p-[3mm] text-center">
                  <ShopLogo vendor={v} size={30} />
                  <p className="line-clamp-1 w-full text-[4.2mm] font-bold leading-tight">{v.shopName}</p>
                  <span className="block w-[29mm]">{qr}</span>
                  <span style={{ zoom: 0.6 }}>
                    <Logo />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
