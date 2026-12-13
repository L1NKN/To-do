import {
  addDays,
  format,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
} from "date-fns";
import type { Project, Task, ViewId } from "./types";

export function viewTitle(view: ViewId, projects: Project[]): string {
  switch (view) {
    case "inbox":
      return "Inbox";
    case "today":
      return "Today";
    case "upcoming":
      return "Upcoming";
    default: {
      const id = view.slice("project:".length);
      return projects.find((p) => p.id === id)?.name ?? "Project";
    }
  }
}

export function filterTasks(tasks: Task[], view: ViewId, now = new Date()): Task[] {
  const open = tasks.filter((t) => !t.completedAt);
  const today = startOfDay(now);

  switch (view) {
    case "inbox":
      return open.filter((t) => t.projectId == null);
    case "today":
      return open.filter((t) => {
        if (!t.dueDate) return false;
        const due = parseISO(t.dueDate);
        return isSameDay(due, today) || isBefore(due, today);
      });
    case "upcoming":
      return open
        .filter((t) => t.dueDate != null)
        .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
    default: {
      const id = view.slice("project:".length);
      return open.filter((t) => t.projectId === id);
    }
  }
}

export function formatDueLabel(dueDate: string | null, now = new Date()): string | null {
  if (!dueDate) return null;
  const due = parseISO(dueDate);
  const today = startOfDay(now);
  if (isSameDay(due, today)) return "Today";
  if (isSameDay(due, addDays(today, 1))) return "Tomorrow";
  if (isBefore(due, today)) return "Overdue";
  return format(due, "MMM d");
}

export function isOverdue(dueDate: string | null, now = new Date()): boolean {
  if (!dueDate) return false;
  const due = parseISO(dueDate);
  return isBefore(due, startOfDay(now));
}
