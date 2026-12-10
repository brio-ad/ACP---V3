import type { ComponentPropsWithRef, InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Search } from "lucide-react";
import { cx } from "./utils";

export const inputClass =
  "form-control rounded-brio-control border border-brio-border bg-brio-surface px-3 text-sm text-brio-ink shadow-brio-control outline-none transition-[border-color,box-shadow] duration-150 ease-brio placeholder:text-brio-muted/80 hover:border-brio-ink/30 focus-visible:border-brio-focus focus-visible:ring-2 focus-visible:ring-brio-focus/20 disabled:cursor-not-allowed disabled:bg-brio-hover disabled:text-brio-muted aria-invalid:border-brio-danger aria-invalid:focus-visible:ring-brio-danger/20 motion-reduce:transition-none";

export function Input({ className, ...props }: ComponentPropsWithRef<"input">) {
  return (
    <input
      className={cx(
        inputClass,
        "control-single file:mr-3 file:inline-flex file:h-8 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-brio-ink",
        className,
      )}
      {...props}
    />
  );
}

export function SearchInput({
  label,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div className={cx("relative min-w-0", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brio-muted"
      />
      <Input type="search" aria-label={label} className="pl-9" {...props} />
    </div>
  );
}

export function ToolbarSearchInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <SearchInput
      {...props}
      className={cx("w-full min-w-0 flex-none @min-[64rem]:w-80", className)}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputClass, "py-2", className)} {...props} />;
}
