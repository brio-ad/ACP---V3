import type { ReactNode } from "react";
import { cx } from "./utils";

type Tone = "slate" | "blue" | "green" | "amber" | "rose" | "violet";
const TONES: Record<Tone, string> = {
  slate: "bg-brio-hover text-brio-muted",
  blue: "bg-accent-50 text-accent-700",
  green: "bg-brio-success-bg text-brio-success-ink",
  amber: "bg-brio-warning-bg text-brio-warning-ink",
  rose: "bg-brio-danger-bg text-brio-danger-ink",
  violet: "bg-violet-50 text-violet-700",
};

export function Badge({
  tone = "slate",
  dot,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs leading-4 font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}
