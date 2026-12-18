import { PHOTOS } from "@/lib/photos";

export const metadata = { title: "Crédits photos | ESP Market" };

export default function Credits() {
  return (
    <div className="wrap max-w-3xl pt-5">
      <section>
        <h1 className="text-2xl font-bold">Crédits photos</h1>
        <p className="mt-2 text-sm text-ink-soft">Photos des catégories et des boutiques d&apos;essai (Pexels et Wikimedia Commons). Les photos des produits appartiennent à leurs vendeurs.</p>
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
      </section>
    </div>
  );
}
