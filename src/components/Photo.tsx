import Image from "next/image";

/** Photo optimisée (formats modernes, tailles adaptées à l'écran, chargement différé par défaut). */
export function Photo({
  src,
  alt = "",
  sizes = "(max-width: 640px) 50vw, 240px",
  priority = false,
  className = "object-cover",
}: {
  src: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} fetchPriority={priority ? "high" : undefined} className={className} />;
}
