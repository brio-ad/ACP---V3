import type { ReactNode } from "react";
import { cx } from "./utils";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cx(
        "rounded-brio-panel bg-brio-surface shadow-brio-panel ring-1 ring-brio-subtle",
        className,
      )}
    >
      {children}
    </div>
  );
}
