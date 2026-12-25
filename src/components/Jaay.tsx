/** Jaay, le kangourou d'ESP Market (images détourées dans public/mascotte). */
const POSES = {
  danse: [697, 900],
  "danse-noel": [697, 900],
  cafe: [609, 900],
  "cafe-noel": [609, 900],
  coucou: [637, 900],
  sac: [722, 900],
  cherche: [610, 900],
  dodo: [900, 611],
  telephone: [609, 900],
  bravo: [674, 900],
} as const;

export type JaayPose = keyof typeof POSES;

/** sizes : largeur affichée, pour que le téléphone prenne la petite image quand elle suffit. */
export function Jaay({ pose, className = "", alt = "", first, sizes = "(max-width: 639px) 175px, 290px" }: { pose: JaayPose; className?: string; alt?: string; first?: boolean; sizes?: string }) {
  const [w, h] = POSES[pose];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/mascotte/${pose}.webp`} srcSet={`/mascotte/${pose}-s.webp ${Math.round(w / 2)}w, /mascotte/${pose}.webp ${w}w`} sizes={sizes} alt={alt} width={w} height={h} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} className={`select-none ${className}`} draggable={false} />
  );
}
