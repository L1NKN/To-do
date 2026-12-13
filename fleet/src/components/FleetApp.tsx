"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { QuickAdd } from "@/components/QuickAdd";
import { TaskRow } from "@/components/TaskRow";
import { filterTasks, viewTitle } from "@/lib/view";
import type {
  BootstrapPayload,
  Priority,
  Project,
  Task,
  ViewId,
} from "@/lib/types";

type OptimisticAction =
  | { type: "add"; task: Task }
  | { type: "update"; task: Task }
  | { type: "remove"; id: string }
  | { type: "add-project"; project: Project }
  | { type: "remove-project"; id: string };

type AppState = { projects: Project[]; tasks: Task[] };

function reduceState(state: AppState, action: OptimisticAction): AppState {
  switch (action.type) {
    case "add":
      return { ...state, tasks: [action.task, ...state.tasks] };
    case "update":
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.task.id ? action.task : t)),
      };
    case "remove":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case "add-project":
      return { ...state, projects: [...state.projects, action.project] };
    case "remove-project":
      return {
        projects: state.projects.filter((p) => p.id !== action.id),
        tasks: state.tasks.map((t) =>
          t.projectId === action.id ? { ...t, projectId: null } : t,
        ),
      };
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

export function FleetApp() {
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewId>("today");
  const [quickOpen, setQuickOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [navOpen, setNavOpen] = useState(false);

  const baseState: AppState = useMemo(
    () => ({
      projects: boot?.projects ?? [],
      tasks: boot?.tasks ?? [],
    }),
    [boot],
  );

  const [optimistic, applyOptimistic] = useOptimistic(baseState, reduceState);

  const reload = useCallback(async () => {
    const res = await fetch("/api/bootstrap", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load tasks");
    const data = (await res.json()) as BootstrapPayload;
    setBoot(data);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await reload();
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Load failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (typing) return;
      if (e.key === "q" || e.key === "Q") {
        e.preventDefault();
        setQuickOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const visible = useMemo(
    () => filterTasks(optimistic.tasks, view),
    [optimistic.tasks, view],
  );

  const defaultProjectId =
    view.startsWith("project:") ? view.slice("project:".length) : null;

  async function addTask(input: {
    title: string;
    priority: Priority;
    dueDate: string | null;
    projectId: string | null;
  }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const task: Task = {
      id,
      projectId: input.projectId,
      title: input.title,
      notes: "",
      priority: input.priority,
      dueDate: input.dueDate,
      completedAt: null,
      sortOrder: -1,
      createdAt: now,
      updatedAt: now,
    };

    startTransition(() => applyOptimistic({ type: "add", task }));

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id,
          title: input.title,
          priority: input.priority,
          dueDate: input.dueDate,
          projectId: input.projectId,
        }),
      });
      if (!res.ok) throw new Error("Could not save task");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
      await reload();
    }
  }

  async function patchTask(task: Task, patch: Record<string, unknown>) {
    const next: Task = {
      ...task,
      ...(patch.title !== undefined ? { title: String(patch.title) } : {}),
      ...(patch.priority !== undefined
        ? { priority: patch.priority as Priority }
        : {}),
      ...(patch.dueDate !== undefined
        ? { dueDate: patch.dueDate as string | null }
        : {}),
      ...(patch.projectId !== undefined
        ? { projectId: patch.projectId as string | null }
        : {}),
      ...(patch.completed === true
        ? { completedAt: new Date().toISOString() }
        : {}),
      ...(patch.completed === false ? { completedAt: null } : {}),
      updatedAt: new Date().toISOString(),
    };
    startTransition(() => applyOptimistic({ type: "update", task: next }));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Could not update task");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
      await reload();
    }
  }

  async function deleteTask(task: Task) {
    startTransition(() => applyOptimistic({ type: "remove", id: task.id }));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) throw new Error("Could not delete");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
      await reload();
    }
  }

  async function createProject(e: FormEvent) {
    e.preventDefault();
    const name = projectName.trim();
    if (!name) return;
    const id = crypto.randomUUID();
    const project: Project = {
      id,
      name,
      color: "#0f766e",
      sortOrder: optimistic.projects.length,
    };
    setProjectName("");
    startTransition(() => applyOptimistic({ type: "add-project", project }));
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, name }),
      });
      if (!res.ok) throw new Error("Could not create project");
      await reload();
      setView(`project:${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Project failed");
      await reload();
    }
  }

  if (error && !boot) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <p className="text-[var(--p1)]">{error}</p>
      </main>
    );
  }

  if (!boot) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="loading-pulse text-[var(--muted)] text-sm tracking-wide">
          Opening Fleet…
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <div className="atmosphere" aria-hidden />
      <header className="topbar">
        <button
          type="button"
          className="md:hidden rounded-lg px-2 py-1 text-sm text-[var(--muted)] hover:bg-[var(--chip)]"
          onClick={() => setNavOpen((v) => !v)}
        >
          Menu
        </button>
        <div className="brand-lockup">
          <span className="brand-mark">Fleet</span>
          <span className="brand-tag">faster capture</span>
        </div>
        <div className="topbar-actions">
          {boot.simulated ? (
            <span className="sim-badge" title="Local simulated viewer">
              Dev preview
            </span>
          ) : null}
          <span className="viewer-name">{boot.viewerName}</span>
          <button
            type="button"
            className="add-btn"
            onClick={() => setQuickOpen(true)}
          >
            <span className="add-btn-label">Add task</span>
            <kbd>Q</kbd>
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className={`sidebar ${navOpen ? "open" : ""}`}>
          <nav className="nav-block">
            <NavItem active={view === "inbox"} onClick={() => { setView("inbox"); setNavOpen(false); }}>
              Inbox
              <Count
                n={filterTasks(optimistic.tasks, "inbox").length}
              />
            </NavItem>
            <NavItem active={view === "today"} onClick={() => { setView("today"); setNavOpen(false); }}>
              Today
              <Count n={filterTasks(optimistic.tasks, "today").length} />
            </NavItem>
            <NavItem
              active={view === "upcoming"}
              onClick={() => { setView("upcoming"); setNavOpen(false); }}
            >
              Upcoming
              <Count n={filterTasks(optimistic.tasks, "upcoming").length} />
            </NavItem>
          </nav>

          <div className="nav-block">
            <p className="nav-label">Projects</p>
            {optimistic.projects.map((project) => (
              <NavItem
                key={project.id}
                active={view === `project:${project.id}`}
                onClick={() => {
                  setView(`project:${project.id}`);
                  setNavOpen(false);
                }}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ background: project.color }}
                  />
                  <span className="truncate">{project.name}</span>
                </span>
                <Count
                  n={filterTasks(optimistic.tasks, `project:${project.id}`).length}
                />
              </NavItem>
            ))}
            <form onSubmit={createProject} className="mt-2 flex gap-2">
              <input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="New project"
                className="project-input"
              />
              <button type="submit" className="project-add" aria-label="Add project">
                +
              </button>
            </form>
          </div>
        </aside>

        <main className="main-pane">
          <div className="main-head">
            <h1 className="view-title">{viewTitle(view, optimistic.projects)}</h1>
            <p className="view-sub">
              {visible.length === 0
                ? "Nothing here — press Q to capture."
                : `${visible.length} open`}
            </p>
          </div>

          {error ? (
            <p className="mb-3 text-sm text-[var(--p1)]" role="status">
              {error}
            </p>
          ) : null}

          {visible.length > 0 ? (
            <ul className="task-list">
              {visible.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  project={optimistic.projects.find((p) => p.id === task.projectId)}
                  onToggle={(t) =>
                    patchTask(t, { completed: !t.completedAt })
                  }
                  onPriority={(t, priority) => patchTask(t, { priority })}
                  onDelete={deleteTask}
                />
              ))}
            </ul>
          ) : (
            <button
              type="button"
              className="empty-cta"
              onClick={() => setQuickOpen(true)}
            >
              Capture a task
            </button>
          )}
        </main>
      </div>

      <QuickAdd
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        projects={optimistic.projects}
        defaultProjectId={defaultProjectId}
        onAdd={addTask}
      />
    </div>
  );
}

function NavItem({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`nav-item ${active ? "active" : ""}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Count({ n }: { n: number }) {
  if (n <= 0) return <span />;
  return <span className="count">{n}</span>;
}
