import { requireViewer, privateHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;

  await sql(
    `update tasks set project_id = null, updated_at = now()
     where project_id = $1 and owner_key = $2`,
    [id, viewer.ownerKey],
  );

  const result = await sql<{ id: string }>(
    "delete from projects where id = $1 and owner_key = $2 returning id",
    [id, viewer.ownerKey],
  );
  if (result.length === 0) {
    return Response.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return new Response(null, { status: 204, headers: privateHeaders });
}
