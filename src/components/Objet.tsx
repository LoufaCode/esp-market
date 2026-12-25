/** Un objet 3D de Noël (public/noel/3d, d'après Fluent Emoji de Microsoft, licence MIT). Le mot à côté dit déjà tout : l'image est décorative. */
export function Objet({ n, size = 30, className = "" }: { n: string; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/noel/3d/${n}.webp`} alt="" width={size} height={size} draggable={false} className={`objet objet-${n} ${className}`} style={{ width: size, height: size }} />
  );
}
