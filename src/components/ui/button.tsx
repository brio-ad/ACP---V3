import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-brio-primary text-brio-ink enabled:hover:bg-brio-primary-hover enabled:active:bg-brio-primary-active",
  secondary:
    "border border-brio-border bg-brio-surface text-brio-ink enabled:hover:border-brio-ink/30 enabled:hover:bg-brio-hover enabled:active:bg-brio-subtle",
  ghost:
    "text-brio-muted enabled:hover:bg-brio-hover enabled:hover:text-brio-ink enabled:active:bg-brio-subtle",
  danger:
    "bg-brio-danger text-white enabled:hover:bg-brio-danger-ink enabled:active:bg-brio-danger-ink",
};

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md";
  icon?: ReactNode;
}) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-brio-control font-medium whitespace-nowrap shadow-brio-control transition-[background-color,border-color,color,box-shadow] duration-150 ease-brio focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none [&_svg]:shrink-0",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        variants[variant],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-brio-control text-brio-muted transition-[background-color,color] duration-150 ease-brio hover:bg-brio-hover hover:text-brio-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
