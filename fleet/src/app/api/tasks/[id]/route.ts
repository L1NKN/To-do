import { requireViewer, privateHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mapTask, type Priority, type TaskRow } from "@/lib/types";

export const dynamic = "force-dynamic";

type PatchBody = {
  title?: string;
  notes?: string;
  priority?: number;
  dueDate?: string | null;
  projectId?: string | null;
  completed?: boolean;
};

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const { id } = await context.params;
  let body: PatchBody;
  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400, headers: privateHeaders });
  }

  const existing = await sql<TaskRow>(
    `select id, project_id, title, notes, priority, due_date,
            completed_at, sort_order, created_at, updated_at
     from tasks where id = $1 and owner_key = $2`,
    [id, viewer.ownerKey],
  );
  if (existing.length === 0) {
    return Response.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }

  const current = existing[0];
  const title =
    body.title !== undefined ? body.title.trim() : current.title;
  if (!title) {
    return Response.json({ error: "Title required" }, { status: 400, headers: privateHeaders });
  }

  const notes = body.notes !== undefined ? body.notes : current.notes;
  const priority =
    body.priority !== undefined
      ? normalizePriority(body.priority)
      : normalizePriority(current.priority);
  const dueDate =
    body.dueDate !== undefined ? normalizeDate(body.dueDate) : normalizeDate(current.due_date);
  let projectId =
    body.projectId !== undefined ? body.projectId : current.project_id;

  if (projectId) {
    const owned = await sql<{ id: string }>(
      "select id from projects where id = $1 and owner_key = $2",
      [projectId, viewer.ownerKey],
    );
    if (owned.length === 0) {
      return Response.json({ error: "Project not found" }, { status: 404, headers: privateHeaders });
    }
  }

  let completedAt = current.completed_at;
  if (body.completed === true) {
    completedAt = new Date().toISOString();
  } else if (body.completed === false) {
    completedAt = null;
  }

  await sql(
    `update tasks
     set title = $1,
         notes = $2,
         priority = $3,
         due_date = $4,
         project_id = $5,
         completed_at = $6,
         updated_at = now()
     where id = $7 and owner_key = $8`,
    [title, notes, priority, dueDate, projectId, completedAt, id, viewer.ownerKey],
  );

  const rows = await sql<TaskRow>(
    `select id, project_id, title, notes, priority, due_date,
            completed_at, sort_order, created_at, updated_at
     from tasks where id = $1 and owner_key = $2`,
    [id, viewer.ownerKey],
  );

  return Response.json(mapTask(rows[0]), { headers: privateHeaders });
}

export async function DELETE(request: Request, context: RouteContext) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;

  const result = await sql<{ id: string }>(
    "delete from tasks where id = $1 and owner_key = $2 returning id",
    [id, viewer.ownerKey],
  );
  if (result.length === 0) {
    return Response.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return new Response(null, { status: 204, headers: privateHeaders });
}

function normalizePriority(value: number): Priority {
  if (value === 1 || value === 2 || value === 3 || value === 4) return value;
  return 4;
}

function normalizeDate(value: string | Date | null | undefined): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return null;
  return value.slice(0, 10);
}
