import { productImage, productOg } from "@/lib/og";
import { getCatalog } from "@/lib/server-catalog";

export async function GET(req: Request, { params }: RouteContext<"/apercu/p/[id]">) {
  const { id } = await params;
  const c = await getCatalog();
  const p = c.products.find((x) => x.id === id);
  if (!p) return Response.redirect(new URL("/apercu.jpg", req.url));
  const v = c.vendors.find((x) => x.id === p.vendorId);
  // Une seule adresse par version : sinon « ?v=1, ?v=2… » ferait redessiner l'image à l'infini.
  const { url } = productOg(p, v);
  const at = new URL(req.url);
  return at.pathname + at.search === url ? productImage(p, v, at.origin) : Response.redirect(new URL(url, req.url));
}
