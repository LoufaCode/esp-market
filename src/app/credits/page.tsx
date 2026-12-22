import { PHOTOS } from "@/lib/photos";

/** Photos retravaillées pour les rayons, les affiches et les maquettes (Pexels). */
const REWORKED = [29684985, 34481088, 6461392, 8079829, 16266295, 8263851, 210927, 12039670, 8099471, 16407082, 12024975, 6787035, 7319168, 6612385, 36905236];

export const metadata = { title: "Crédits photos | ESP Market" };

export default function Credits() {
  return (
    <div className="wrap max-w-3xl pt-5">
      <section>
        <h1 className="text-2xl font-bold">Crédits photos</h1>
        <p className="mt-2 text-sm text-ink-soft">Photos des boutiques d&apos;essai (Pexels et Wikimedia Commons). Les photos des produits appartiennent à leurs vendeurs.</p>
        <ul className="mt-4 divide-y divide-line text-sm">
          {Object.entries(PHOTOS).map(([id, p]) => (
            <li key={id} className="flex items-center gap-3 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" className="h-10 w-10 rounded-lg object-cover" loading="lazy" />
              <a href={p.page} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate hover:underline">
                {p.author || "Auteur inconnu"}
              </a>
              <span className="text-ink-soft">{p.license}</span>
            </li>
          ))}
        </ul>
        <h2 className="mt-8 font-bold">Rayons, affiches et maquettes</h2>
        <p className="mt-2 text-sm text-ink-soft">Photos de Pexels, détourées ou recolorées par ESP Market.</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {REWORKED.map((id) => (
            <a key={id} href={`https://www.pexels.com/photo/${id}/`} target="_blank" rel="noreferrer" className="hover:underline">
              Photo {id}
            </a>
          ))}
        </p>
      </section>
    </div>
  );
}
