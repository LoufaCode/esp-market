import Image from "next/image";
import { CREDITS } from "@/lib/credits";

export const metadata = { title: "Crédits photos" };

export default function Credits() {
  return (
    <div className="mx-auto max-w-3xl px-2 py-3 sm:px-4">
      <section className="box">
        <h1 className="border-b border-line px-4 py-3 text-lg font-semibold">Crédits photos</h1>
        <p className="px-4 pt-3 text-sm text-ink-soft">
          Photos des boutiques de démonstration, hébergées sur ce site (redimensionnées). Les photos Wikimedia sont sous licence CC BY-SA 4.0 : leurs versions redimensionnées
          sont partagées sous la même licence. Une fois le site lancé, elles seront remplacées par des photos prises sur le campus.
        </p>
        <ul className="divide-y divide-line text-sm">
          {CREDITS.map((p) => (
            <li key={p.file} className="flex items-center gap-3 px-4 py-2">
              <Image src={p.file} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />
              <a href={p.page} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate underline-offset-2 hover:underline">
                {p.author}
              </a>
              <span className="shrink-0 text-ink-soft">{p.license}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
