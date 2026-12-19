import { shopImage, shopPhotos } from "@/lib/og";
import { getCatalog } from "@/lib/server-catalog";

export async function GET(req: Request, { params }: RouteContext<"/apercu/v/[slug]">) {
  const { slug } = await params;
  const c = await getCatalog();
  const v = c.vendors.find((x) => x.slug === slug);
  return v ? shopImage(v, shopPhotos(c.products, v.id), new URL(req.url).origin) : Response.redirect(new URL("/apercu.jpg", req.url));
}
