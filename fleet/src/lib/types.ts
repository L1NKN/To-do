export type Priority = 1 | 2 | 3 | 4;

export type Project = {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
};

export type Task = {
  id: string;
  projectId: string | null;
  title: string;
  notes: string;
  priority: Priority;
  dueDate: string | null;
  completedAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type ViewId = "inbox" | "today" | "upcoming" | `project:${string}`;

export type BootstrapPayload = {
  viewerName: string;
  simulated: boolean;
  projects: Project[];
  tasks: Task[];
};

export type TaskRow = {
  id: string;
  project_id: string | null;
  title: string;
  notes: string;
  priority: number;
  due_date: string | null;
  completed_at: Date | string | null;
  sort_order: number;
  created_at: Date | string;
  updated_at: Date | string;
};

export type ProjectRow = {
  id: string;
  name: string;
  color: string;
  sort_order: number;
};

export function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    sortOrder: row.sort_order,
  };
}

export function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    notes: row.notes,
    priority: clampPriority(row.priority),
    dueDate: toDateOnly(row.due_date),
    completedAt: toIso(row.completed_at),
    sortOrder: row.sort_order,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
  };
}

function clampPriority(value: number): Priority {
  if (value === 1 || value === 2 || value === 3 || value === 4) return value;
  return 4;
}

function toDateOnly(value: Date | string | null): string | null {
  if (value == null) return null;
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return value.slice(0, 10);
}

function toIso(value: Date | string | null): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}
