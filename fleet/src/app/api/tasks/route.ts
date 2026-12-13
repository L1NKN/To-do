import { requireViewer, privateHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mapTask, type Priority, type TaskRow } from "@/lib/types";

export const dynamic = "force-dynamic";

type CreateBody = {
  id?: string;
  title?: string;
  notes?: string;
  priority?: number;
  dueDate?: string | null;
  projectId?: string | null;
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

  const title = body.title?.trim() ?? "";
  if (!title) {
    return Response.json({ error: "Title required" }, { status: 400, headers: privateHeaders });
  }

  const id = body.id?.trim() || crypto.randomUUID();
  const priority = normalizePriority(body.priority);
  const dueDate = normalizeDate(body.dueDate);
  const projectId = body.projectId ?? null;
  const notes = body.notes?.trim() ?? "";

  if (projectId) {
    const owned = await sql<{ id: string }>(
      "select id from projects where id = $1 and owner_key = $2",
      [projectId, viewer.ownerKey],
    );
    if (owned.length === 0) {
      return Response.json({ error: "Project not found" }, { status: 404, headers: privateHeaders });
    }
  }

  const sortRows = await sql<{ next: number }>(
    `select coalesce(min(sort_order), 0) - 1 as next
     from tasks where owner_key = $1 and completed_at is null`,
    [viewer.ownerKey],
  );
  const sortOrder = sortRows[0]?.next ?? 0;

  await sql(
    `insert into tasks
      (id, owner_key, project_id, title, notes, priority, due_date, sort_order)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, viewer.ownerKey, projectId, title, notes, priority, dueDate, sortOrder],
  );

  const rows = await sql<TaskRow>(
    `select id, project_id, title, notes, priority, due_date,
            completed_at, sort_order, created_at, updated_at
     from tasks where id = $1 and owner_key = $2`,
    [id, viewer.ownerKey],
  );

  return Response.json(mapTask(rows[0]), { status: 201, headers: privateHeaders });
}

function normalizePriority(value: number | undefined): Priority {
  if (value === 1 || value === 2 || value === 3 || value === 4) return value;
  return 4;
}

function normalizeDate(value: string | null | undefined): string | null {
  if (value == null || value === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value;
}
