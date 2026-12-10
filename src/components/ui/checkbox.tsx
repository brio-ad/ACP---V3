import { useEffect, useRef } from "react";
import { Check, Minus } from "lucide-react";
import { cx } from "./utils";

export function Checkbox({
  checked,
  indeterminate,
  onChange,
  label,
  title,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
  title?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);

  return (
    <label
      title={title}
      className="relative inline-flex size-5 cursor-pointer items-center justify-center align-middle"
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        aria-checked={indeterminate ? "mixed" : checked}
        aria-label={label}
        onChange={onChange}
        onClick={(event) => event.stopPropagation()}
        className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden
        className={cx(
          "inline-flex size-[18px] items-center justify-center rounded-[5px] border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brio-focus",
          checked || indeterminate
            ? "border-brio-primary-active bg-brio-primary text-brio-ink"
            : "border-brio-border bg-brio-surface peer-hover:border-brio-ink/40",
        )}
      >
        {indeterminate ? (
          <Minus className="size-3.5" strokeWidth={3} />
        ) : checked ? (
          <Check className="size-3.5" strokeWidth={3} />
        ) : null}
      </span>
    </label>
  );
}
