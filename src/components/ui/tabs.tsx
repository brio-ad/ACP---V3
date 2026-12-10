import { cx } from "./utils";

export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: string }[];
}) {
  return (
    <div
      role="tablist"
      aria-label="Workspace tools"
      className="isolate flex max-w-full flex-wrap border-b border-brio-border"
    >
      {tabs.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            id={`customer-tab-${t.value}`}
            aria-controls="customer-tab-panel"
            tabIndex={on ? 0 : -1}
            aria-selected={on}
            onClick={() => onChange(t.value)}
            onKeyDown={(event) => {
              const index = tabs.indexOf(t);
              const next = {
                ArrowRight: (index + 1) % tabs.length,
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              const tab = tabs[next].value;
              onChange(tab);
              document.getElementById(`customer-tab-${tab}`)?.focus();
            }}
            className={cx(
              "relative -mb-px flex min-h-10 min-w-max flex-none items-center justify-center rounded-t-brio-control border border-transparent border-b-2 px-3 py-2 text-xs font-medium transition-colors duration-120 ease-brio focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brio-focus motion-reduce:transition-none @min-[30rem]:px-5 @min-[30rem]:text-sm",
              on
                ? "border-t-brio-subtle border-r-brio-subtle border-b-brio-primary border-l-brio-subtle bg-brio-surface font-semibold text-brio-ink"
                : "text-brio-muted before:absolute before:inset-y-3 before:left-0 before:w-px before:bg-brio-border first:before:hidden hover:border-b-brio-border hover:bg-brio-hover hover:text-brio-ink",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
