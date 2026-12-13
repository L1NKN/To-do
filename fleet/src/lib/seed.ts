import { addDays, format } from "date-fns";
import { sql } from "./db";

export async function ensureSeeded(ownerKey: string): Promise<void> {
  const existing = await sql<{ count: string }>(
    "select count(*)::text as count from projects where owner_key = $1",
    [ownerKey],
  );
  if (Number(existing[0]?.count ?? 0) > 0) return;

  const personalId = crypto.randomUUID();
  const workId = crypto.randomUUID();
  const today = format(new Date(), "yyyy-MM-dd");
  const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");

  await sql(
    `insert into projects (id, owner_key, name, color, sort_order)
     values ($1, $2, 'Personal', '#0f766e', 0), ($3, $2, 'Work', '#1d4ed8', 1)`,
    [personalId, ownerKey, workId],
  );

  const samples: Array<{
    id: string;
    projectId: string | null;
    title: string;
    priority: number;
    dueDate: string | null;
    sort: number;
  }> = [
    {
      id: crypto.randomUUID(),
      projectId: null,
      title: "Capture something with Q — type tomorrow p1 #Work",
      priority: 2,
      dueDate: today,
      sort: 0,
    },
    {
      id: crypto.randomUUID(),
      projectId: workId,
      title: "Ship the weekly update",
      priority: 1,
      dueDate: today,
      sort: 1,
    },
    {
      id: crypto.randomUUID(),
      projectId: personalId,
      title: "Book dentist appointment",
      priority: 3,
      dueDate: tomorrow,
      sort: 2,
    },
    {
      id: crypto.randomUUID(),
      projectId: personalId,
      title: "Read for 20 minutes",
      priority: 4,
      dueDate: null,
      sort: 3,
    },
  ];

  for (const sample of samples) {
    await sql(
      `insert into tasks
        (id, owner_key, project_id, title, notes, priority, due_date, sort_order)
       values ($1, $2, $3, $4, '', $5, $6, $7)`,
      [
        sample.id,
        ownerKey,
        sample.projectId,
        sample.title,
        sample.priority,
        sample.dueDate,
        sample.sort,
      ],
    );
  }
}
