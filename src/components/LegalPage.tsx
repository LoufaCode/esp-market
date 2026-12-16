export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-3 py-6 sm:px-4">
      <div className="box p-5 sm:p-8 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:mt-1 [&_p]:mt-2 [&_p]:leading-relaxed [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-ink-soft">Dernière mise à jour : {updated}</p>
        <p className="mt-3 rounded-xl bg-[#fff4d6] p-3 text-sm text-[#5c3d00]">
          Projet de texte rédigé par l&apos;équipe du projet. Il doit être relu par un juriste et adapté après accord de l&apos;École avant une ouverture publique.
        </p>
        {children}
      </div>
    </article>
  );
}
