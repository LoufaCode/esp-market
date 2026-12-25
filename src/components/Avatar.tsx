import { imageUrl } from "@/lib/backend";

/** Une personne : ronde. Une boutique, elle, est carrée (ShopLogo) : on ne confond pas les deux. */
export function Avatar({ name, photo, size = 44 }: { name: string; photo?: string | null; size?: number }) {
  if (photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl(photo)} alt="" width={size} height={size} className="shrink-0 rounded-full bg-page object-cover" style={{ width: size, height: size }} />;
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-navy font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}
