import { shopImage, shopOg, shopPhotos } from "@/lib/og";
import { getCatalog } from "@/lib/server-catalog";

export async function GET(req: Request, { params }: RouteContext<"/apercu/v/[slug]">) {
  const { slug } = await params;
  const c = await getCatalog();
  const v = c.vendors.find((x) => x.slug === slug);
  if (!v) return Response.redirect(new URL("/apercu.jpg", req.url));
  const photos = shopPhotos(c.products, v.id);
  // Une seule adresse par version, comme pour les produits.
  const { url } = shopOg(v, photos);
  const at = new URL(req.url);
  return at.pathname + at.search === url ? shopImage(v, photos, at.origin) : Response.redirect(new URL(url, req.url));
}
