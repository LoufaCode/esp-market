/**
 * Le « sac qui sourit » : deux points (vendeur, acheteur) reliés par un sourire = le pont.
 * Voir DESIGN.md.
 */
export function LogoMark({ size = 36, tile = false }: { size?: number; tile?: boolean }) {
  const bag = tile ? "#FFF6EC" : "#FF6B1A";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {tile && <rect width="64" height="64" rx="16" fill="#FF6B1A" />}
      <path d="M22 25 C22 11 42 11 42 25" fill="none" stroke={bag} strokeWidth="5" strokeLinecap="round" />
      <rect x="10" y="22" width="44" height="34" rx="10" fill={bag} />
      <circle cx="22.5" cy="37" r="4" fill="#0F1A3C" />
      <circle cx="41.5" cy="37" r="4" fill="#0F1A3C" />
      <path d="M22.5 37 Q32 52 41.5 37" fill="none" stroke="#0F1A3C" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** `light` : sur fond sombre (en-tête). */
/** `noel` : sur le menu rouge, le sac met son bonnet. */
export function Logo({ size = 34, light = false, noel = false }: { size?: number; light?: boolean; noel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {noel ? (
        <span className="logo-hat relative">
          <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
            <rect x="10" y="22" width="44" height="34" rx="10" fill="#FFF6EC" />
            <circle cx="22.5" cy="37" r="4" fill="#0F1A3C" />
            <circle cx="41.5" cy="37" r="4" fill="#0F1A3C" />
            <path d="M22.5 37 Q32 52 41.5 37" fill="none" stroke="#0F1A3C" strokeWidth="4" strokeLinecap="round" />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/noel/3d/bonnet.webp" alt="" />
        </span>
      ) : (
        <LogoMark size={size} />
      )}
      <span className="text-[1.45rem] font-semibold leading-none tracking-tight" style={{ fontFamily: "var(--font-logo)" }}>
        <span className={light || noel ? "text-white" : "text-[var(--logo)]"}>ESP</span>
        <span className={`ml-px ${noel ? "text-[#ffc21a]" : "text-madd"}`}>market</span>
      </span>
    </span>
  );
}
