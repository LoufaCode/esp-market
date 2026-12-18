/** Jaay, le kangourou d'ESP Market (images détourées dans public/mascotte). */
const POSES = {
  hero: [423, 778],
  coucou: [598, 900],
  rire: [598, 900],
  sac: [669, 900],
  cherche: [568, 900],
  dodo: [898, 499],
  telephone: [372, 889],
  bravo: [580, 865],
} as const;

export type JaayPose = keyof typeof POSES;

export function Jaay({ pose, className = "", alt = "" }: { pose: JaayPose; className?: string; alt?: string }) {
  const [w, h] = POSES[pose];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/mascotte/${pose}.webp`} alt={alt} width={w} height={h} loading="lazy" className={`h-auto select-none ${className}`} draggable={false} />
  );
}
