import type { ReactNode } from "react";
import { cx } from "./utils";

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "md",
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-brio-panel border border-brio-subtle bg-brio-hover p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-all",
            size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
            value === o.value
              ? "bg-brio-surface text-brio-ink shadow-brio-control ring-1 ring-brio-border/60"
              : "text-brio-muted hover:text-brio-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
