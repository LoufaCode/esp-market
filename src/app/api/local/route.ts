/** Remplace Supabase pendant le développement. N'existe pas en ligne. */
const off = () => new Response("Introuvable", { status: 404 });

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") return off();
  const { callLocal, photos } = await import("@/lib/local/db");
  const photo = new URL(req.url).searchParams.get("photo");
  if (photo) {
    photos.set(photo, { type: req.headers.get("content-type") ?? "image/webp", data: await req.arrayBuffer() });
    return Response.json({});
  }
  const { fn, args, user } = await req.json();
  try {
    return Response.json({ data: (await callLocal(user, fn, args)) ?? null, error: null });
  } catch (e) {
    return Response.json({ data: null, error: { message: (e as Error).message, code: (e as { code?: string }).code } });
  }
}

export async function GET(req: Request) {
  if (process.env.NODE_ENV !== "development") return off();
  const { photos, ACCOUNTS } = await import("@/lib/local/db");
  const photo = new URL(req.url).searchParams.get("photo");
  if (!photo) return Response.json(ACCOUNTS);
  const f = photos.get(photo);
  return f ? new Response(f.data, { headers: { "content-type": f.type } }) : off();
}
