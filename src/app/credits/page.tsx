import { PHOTOS } from "@/lib/photos";

export const metadata = { title: "Crédits photos · ESP Market" };

export default function Credits() {
  return (
    <div className="mx-auto max-w-3xl px-2 py-3 sm:px-4">
      <section className="box">
        <h1 className="border-b border-line px-4 py-3 text-lg font-semibold">Crédits photos</h1>
        <p className="px-4 pt-3 text-sm text-ink-soft">Photos de démonstration (Pexels et Wikimedia Commons), pour la maquette uniquement.</p>
        <ul className="divide-y divide-line text-sm">
          {Object.entries(PHOTOS).map(([id, p]) => (
            <li key={id} className="flex items-center gap-3 px-4 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" className="h-10 w-10 rounded-lg object-cover" loading="lazy" />
              <a href={p.page} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate hover:underline">
                {p.author || "Auteur inconnu"}
              </a>
              <span className="text-ink-soft">{p.license}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
