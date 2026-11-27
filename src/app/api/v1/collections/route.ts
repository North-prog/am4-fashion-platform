import { listCollections } from "@/server/services/content";

export const dynamic = "force-dynamic";

/** Public read API: published collections (all languages). */
export async function GET() {
  try {
    const collections = await listCollections();
    return Response.json({ data: collections.map(({ id, slug, title, subtitle, season, year, cover }) => ({ id, slug, title, subtitle, season, year, cover })) });
  } catch (err) {
    console.error("[api/collections]", err);
    return Response.json({ error: { code: "server_error", message: "Could not load collections" } }, { status: 500 });
  }
}
