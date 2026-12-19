import { productImage } from "@/lib/og";
import { getCatalog } from "@/lib/server-catalog";

export async function GET(req: Request, { params }: RouteContext<"/apercu/p/[id]">) {
  const { id } = await params;
  const c = await getCatalog();
  const p = c.products.find((x) => x.id === id);
  return p ? productImage(p, c.vendors.find((v) => v.id === p.vendorId), new URL(req.url).origin) : Response.redirect(new URL("/apercu.jpg", req.url));
}
