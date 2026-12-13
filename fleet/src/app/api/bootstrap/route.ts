import { requireViewer, privateHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  mapProject,
  mapTask,
  type BootstrapPayload,
  type ProjectRow,
  type TaskRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  await ensureSeeded(viewer.ownerKey);

  const [projects, tasks] = await Promise.all([
    sql<ProjectRow>(
      `select id, name, color, sort_order
       from projects
       where owner_key = $1
       order by sort_order asc, created_at asc`,
      [viewer.ownerKey],
    ),
    sql<TaskRow>(
      `select id, project_id, title, notes, priority, due_date,
              completed_at, sort_order, created_at, updated_at
       from tasks
       where owner_key = $1
       order by
         case when completed_at is null then 0 else 1 end,
         priority asc,
         due_date nulls last,
         sort_order asc,
         created_at asc`,
      [viewer.ownerKey],
    ),
  ]);

  const payload: BootstrapPayload = {
    viewerName: viewer.name,
    simulated: viewer.simulated,
    projects: projects.map(mapProject),
    tasks: tasks.map(mapTask),
  };

  return Response.json(payload, { headers: privateHeaders });
}
