import { Doc } from "@/components/Doc";
import { PHOTOS } from "@/lib/photos";

/** Photos retravaillées pour les rayons, les affiches et les maquettes (Pexels). */
const REWORKED = [29684985, 34481088, 6461392, 8079829, 16266295, 8263851, 210927, 12039670, 8099471, 16407082, 12024975, 6787035, 7319168, 6612385, 36905236, 22432991, 7810603, 26891736];

export const metadata = { title: "Crédits photos | ESP Market" };

export default function Credits() {
  return (
    <Doc
      href="/credits"
      title="Crédits photos"
      lead="Merci aux photographes qui partagent leur travail."
      pose="danse"
      tone="orange"
      top={
        <>
          <p className="mt-8 max-w-2xl text-ink-soft">Photos libres de Pexels et de Wikimedia Commons. Touche une photo pour voir sa page. Celles des produits appartiennent à leurs vendeurs.</p>
          <ul className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-4 lg:grid-cols-8">
            {Object.entries(PHOTOS).map(([id, p]) => (
              <li key={id} className="min-w-0">
                <a href={p.page} target="_blank" rel="noreferrer" className="group block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt="" className="aspect-square w-full rounded-xl bg-page object-cover" loading="lazy" />
                  <span className="mt-1.5 block truncate text-sm font-medium group-hover:underline">{p.author || "Auteur inconnu"}</span>
                  <span className="block truncate text-xs text-ink-soft">{p.license}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <h2>Rayons, affiches et maquettes</h2>
      <p>Photos de Pexels, détourées ou recolorées par ESP Market.</p>
      <p>Bonnet du logo et flocons du menu : Fluent Emoji de Microsoft (licence MIT), retouchés par ESP Market.</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {REWORKED.map((id) => (
          <a key={id} href={`https://www.pexels.com/photo/${id}/`} target="_blank" rel="noreferrer">
            Photo {id}
          </a>
        ))}
      </p>
    </Doc>
  );
}
