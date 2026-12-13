import { requireViewer, privateHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mapProject, type ProjectRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const COLORS = ["#0f766e", "#1d4ed8", "#b45309", "#be123c", "#7c3aed", "#0e7490"];

type CreateBody = {
  id?: string;
  name?: string;
  color?: string;
};

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  let body: CreateBody;
  try {
    body = (await request.json()) as CreateBody;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400, headers: privateHeaders });
  }

  const name = body.name?.trim() ?? "";
  if (!name) {
    return Response.json({ error: "Name required" }, { status: 400, headers: privateHeaders });
  }

  const id = body.id?.trim() || crypto.randomUUID();
  const color =
    body.color && /^#[0-9a-fA-F]{6}$/.test(body.color)
      ? body.color
      : COLORS[Math.floor(Math.random() * COLORS.length)];

  const sortRows = await sql<{ next: number }>(
    `select coalesce(max(sort_order), -1) + 1 as next
     from projects where owner_key = $1`,
    [viewer.ownerKey],
  );
  const sortOrder = sortRows[0]?.next ?? 0;

  await sql(
    `insert into projects (id, owner_key, name, color, sort_order)
     values ($1, $2, $3, $4, $5)`,
    [id, viewer.ownerKey, name, color, sortOrder],
  );

  const rows = await sql<ProjectRow>(
    `select id, name, color, sort_order from projects where id = $1 and owner_key = $2`,
    [id, viewer.ownerKey],
  );

  return Response.json(mapProject(rows[0]), { status: 201, headers: privateHeaders });
}
