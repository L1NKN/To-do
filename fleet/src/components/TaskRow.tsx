"use client";

import { PriorityDot } from "@/components/PriorityDot";
import { formatDueLabel, isOverdue } from "@/lib/view";
import type { Priority, Project, Task } from "@/lib/types";

export function TaskRow({
  task,
  project,
  onToggle,
  onPriority,
  onDelete,
}: {
  task: Task;
  project: Project | undefined;
  onToggle: (task: Task) => void;
  onPriority: (task: Task, priority: Priority) => void;
  onDelete: (task: Task) => void;
}) {
  const dueLabel = formatDueLabel(task.dueDate);
  const overdue = isOverdue(task.dueDate);
  const done = Boolean(task.completedAt);

  return (
    <li
      className={`task-row group flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors ${
        done ? "opacity-55" : "hover:bg-[var(--row-hover)]"
      }`}
    >
      <button
        type="button"
        className="mt-0.5 shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        aria-label={done ? "Mark incomplete" : "Complete task"}
        onClick={() => onToggle(task)}
      >
        <PriorityDot priority={task.priority} size={18} />
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={`text-[15px] leading-snug tracking-[-0.01em] ${
            done ? "line-through text-[var(--muted)]" : "text-[var(--ink)]"
          }`}
        >
          {task.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
          {project ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: project.color }}
              />
              {project.name}
            </span>
          ) : null}
          {dueLabel ? (
            <span className={overdue && !done ? "text-[var(--p1)] font-medium" : ""}>
              {dueLabel}
            </span>
          ) : null}
        </div>
      </div>

      <div className="task-actions hidden md:flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        {([1, 2, 3, 4] as Priority[]).map((p) => (
          <button
            key={p}
            type="button"
            className="rounded-md p-1 hover:bg-[var(--chip)]"
            aria-label={`Set priority ${p}`}
            onClick={() => onPriority(task, p)}
          >
            <PriorityDot priority={p} size={12} />
          </button>
        ))}
        <button
          type="button"
          className="rounded-md px-2 py-1 text-xs text-[var(--muted)] hover:bg-[var(--chip)] hover:text-[var(--p1)]"
          onClick={() => onDelete(task)}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
