import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { getCurrentUser, isStaff } from "@/server/auth/session";

/** Serves a private upload to its owner, the owner of its order, or staff. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const db = await getDb();
  const file = await db.query.files.findFirst({ where: eq(schema.files.id, id) });
  if (!file) return new Response("Not found", { status: 404 });
  let allowed = isStaff(user) || file.ownerId === user.id;
  if (!allowed && file.orderId) {
    const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, file.orderId), columns: { userId: true } });
    allowed = order?.userId === user.id;
  }
  if (!allowed) return new Response("Not found", { status: 404 });
  const inline = file.contentType.startsWith("image/") || file.contentType === "application/pdf";
  return new Response(new Uint8Array(file.data as unknown as ArrayBuffer), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(file.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(file.filename)}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
