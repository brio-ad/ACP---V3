import type { ReactNode } from "react";
import { cx } from "./ui/utils";
import { Badge } from "./ui/badge";
export { cx } from "./ui/utils";
export { Button, IconButton } from "./ui/button";
export { Input, SearchInput, ToolbarSearchInput, Textarea } from "./ui/input";
export { Select } from "./ui/select";
export { Checkbox } from "./ui/checkbox";
export { Switch } from "./ui/switch";
export { Modal } from "./ui/dialog";
export { Badge } from "./ui/badge";
export { Card } from "./ui/card";
export { Segmented } from "./ui/segmented";
export { Tabs } from "./ui/tabs";

export function Field({
  label,
  hint,
  error,
  children,
  optional,
  required,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 flex items-baseline gap-2 text-sm leading-5 font-medium text-brio-ink">
        {label}
        {required && (
          <span aria-hidden className="text-brio-danger-ink">
            *
          </span>
        )}
        {optional && <span className="text-xs font-normal text-brio-muted">Optional</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs leading-5 text-brio-danger-ink">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs leading-5 text-brio-muted">{hint}</span>
      ) : null}
    </label>
  );
}

const AVATAR_COLORS = [
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-emerald-100 text-emerald-800",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-800",
  "bg-indigo-100 text-indigo-800",
];

export function Avatar({
  name,
  size = "md",
  tone = "color",
}: {
  name: string;
  size?: "sm" | "md" | "profile";
  tone?: "color" | "neutral";
}) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  const color =
    tone === "neutral"
      ? "bg-brio-hover text-brio-ink ring-1 ring-inset ring-brio-subtle"
      : AVATAR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        color,
        size === "sm"
          ? "size-7 text-[11px]"
          : size === "profile"
            ? "size-8 text-xs"
            : "size-8.5 text-xs",
      )}
    >
      {initials}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1 basis-56">
        {eyebrow && (
          <p className="mb-1.5 text-xs font-medium tracking-wide text-accent-600 uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-slate-950">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-16">
      <div className="mb-4 flex size-11 items-center justify-center rounded-brio-panel bg-brio-hover text-brio-muted">
        {icon}
      </div>
      <p className="font-medium text-brio-ink">{title}</p>
      <p className="mt-2 max-w-sm text-sm text-brio-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={cx("mt-0.5 text-xl font-semibold tabular-nums tracking-tight", tone)}>
        {value}
      </p>
    </div>
  );
}

export function CustomerMark({
  customer,
  size = "md",
}: {
  customer: { name: string; color: string };
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "size-14 text-xl rounded-brio-panel"
      : size === "sm"
        ? "size-8 text-xs rounded-brio-panel"
        : "size-9 text-sm rounded-brio-panel";
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center justify-center font-semibold text-brio-ink",
        dims,
      )}
      style={{
        backgroundColor: `color-mix(in srgb, ${customer.color} 12%, white)`,
      }}
    >
      {customer.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()}
    </span>
  );
}

export function CustomerStatusBadge({ status }: { status: "active" | "pending" | "error" }) {
  if (status === "active")
    return (
      <Badge tone="green" dot>
        Directory ready
      </Badge>
    );
  if (status === "pending")
    return (
      <Badge tone="amber" dot>
        Setup pending
      </Badge>
    );
  return (
    <Badge tone="rose" dot>
      Needs attention
    </Badge>
  );
}
