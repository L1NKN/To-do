import * as chrono from "chrono-node";
import { format } from "date-fns";
import type { Priority } from "./types";

export type ParsedQuickAdd = {
  title: string;
  priority: Priority;
  dueDate: string | null;
  projectHint: string | null;
};

const PRIORITY_RE = /\b[pP]([1-4])\b/g;
const PROJECT_RE = /(?:^|\s)#([\w][\w-]*)/g;

export function parseQuickAdd(raw: string, now = new Date()): ParsedQuickAdd {
  let text = raw.trim();
  let priority: Priority = 4;
  let projectHint: string | null = null;

  text = text.replace(PRIORITY_RE, (_, digit: string) => {
    priority = Number(digit) as Priority;
    return " ";
  });

  text = text.replace(PROJECT_RE, (_, name: string) => {
    projectHint = name;
    return " ";
  });

  const results = chrono.parse(text, now, { forwardDate: true });
  let dueDate: string | null = null;
  if (results.length > 0) {
    const hit = results[results.length - 1];
    const date = hit.start.date();
    dueDate = format(date, "yyyy-MM-dd");
    const before = text.slice(0, hit.index).trimEnd();
    const after = text.slice(hit.index + hit.text.length).trimStart();
    text = `${before} ${after}`.trim();
  }

  text = text.replace(/\s{2,}/g, " ").trim();

  return {
    title: text || raw.trim(),
    priority,
    dueDate,
    projectHint,
  };
}
