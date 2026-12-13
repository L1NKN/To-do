"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { parseQuickAdd } from "@/lib/parse-quick-add";
import type { Priority, Project } from "@/lib/types";

export function QuickAdd({
  open,
  onClose,
  projects,
  defaultProjectId,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  defaultProjectId: string | null;
  onAdd: (input: {
    title: string;
    priority: Priority;
    dueDate: string | null;
    projectId: string | null;
  }) => void;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setValue("");
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const preview = parseQuickAdd(value);
  const matchedProject = preview.projectHint
    ? projects.find(
        (p) => p.name.toLowerCase() === preview.projectHint!.toLowerCase(),
      )
    : null;

  function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = parseQuickAdd(value);
    if (!parsed.title) return;
    const resolvedProject =
      parsed.projectHint != null
        ? (matchedProject?.id ?? null)
        : defaultProjectId;

    onAdd({
      title: parsed.title,
      priority: parsed.priority,
      dueDate: parsed.dueDate,
      projectId: resolvedProject,
    });
    onClose();
  }

  return (
    <div className="quick-add-overlay" role="dialog" aria-modal="true" aria-label="Quick add">
      <button type="button" className="quick-add-backdrop" aria-label="Close" onClick={onClose} />
      <form className="quick-add-panel" onSubmit={submit}>
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-sm font-medium text-[var(--muted)]">Quick add</p>
          <kbd className="text-[11px] tracking-wide text-[var(--muted)] bg-[var(--chip)] px-1.5 py-0.5 rounded">
            esc
          </kbd>
        </div>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Call Mom tomorrow p1 #Personal"
          className="w-full bg-transparent text-xl tracking-[-0.02em] text-[var(--ink)] placeholder:text-[var(--faint)] outline-none"
          autoComplete="off"
        />
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
          <Hint>Natural dates</Hint>
          <Hint>p1–p4 priority</Hint>
          <Hint>#project</Hint>
          {preview.dueDate ? <Chip>Due {preview.dueDate}</Chip> : null}
          {preview.priority < 4 ? <Chip>P{preview.priority}</Chip> : null}
          {matchedProject ? <Chip>#{matchedProject.name}</Chip> : null}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm text-[var(--muted)] hover:bg-[var(--chip)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-105 active:translate-y-px"
          >
            Add task
          </button>
        </div>
      </form>
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-[var(--line)] px-2 py-0.5">{children}</span>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-ink)] font-medium">
      {children}
    </span>
  );
}
