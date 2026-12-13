import type { Priority } from "@/lib/types";

const COLORS: Record<Priority, string> = {
  1: "var(--p1)",
  2: "var(--p2)",
  3: "var(--p3)",
  4: "var(--p4)",
};

export function PriorityDot({
  priority,
  size = 14,
}: {
  priority: Priority;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className="inline-block rounded-full border-2 shrink-0"
      style={{
        width: size,
        height: size,
        borderColor: COLORS[priority],
        background:
          priority === 4 ? "transparent" : `color-mix(in srgb, ${COLORS[priority]} 18%, transparent)`,
      }}
    />
  );
}
