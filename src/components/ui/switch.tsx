import { cx } from "./utils";

export function Switch({
  checked,
  onChange,
  label,
  disabled,
  title,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 ease-brio focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
        checked
          ? "border-brio-primary-active bg-brio-primary"
          : "border-brio-border bg-brio-hover enabled:hover:border-brio-ink/30",
      )}
    >
      <span
        aria-hidden
        className={cx(
          "pointer-events-none inline-block size-4 rounded-full transition-transform duration-150 ease-brio motion-reduce:transition-none",
          checked
            ? "translate-x-5.5 bg-brio-ink"
            : "translate-x-1 bg-brio-surface ring-1 ring-brio-border",
        )}
      />
    </button>
  );
}
