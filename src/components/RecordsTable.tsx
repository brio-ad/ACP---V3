import type { ComponentProps, ComponentPropsWithoutRef, ReactNode } from "react";
import { Card, cx } from "./ui";

export function RecordsPage({ children }: { children: ReactNode }) {
  return (
    <Card className="@container flex min-h-min w-full min-w-0 flex-1 flex-col overflow-hidden">
      {children}
    </Card>
  );
}

export function RecordsToolbarControls({
  search,
  navigation,
}: {
  search: ReactNode;
  navigation?: ReactNode;
}) {
  return (
    <div className="flex w-full min-w-0 flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1 basis-64 @[48rem]:max-w-80 [&>div]:w-full">{search}</div>
      {navigation && (
        <div className="ml-auto flex min-w-0 max-w-full justify-end [&>div]:justify-end">
          {navigation}
        </div>
      )}
    </div>
  );
}

export function RecordsHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-0.5 text-sm text-brio-muted">{description}</p>
    </div>
  );
}

export function RecordsTable({ className, ...props }: ComponentPropsWithoutRef<"table">) {
  return <table {...props} className={cx("data-table records-table", className)} />;
}

export function RecordsViewport({
  className,
  fill = false,
  ...props
}: ComponentProps<"div"> & { fill?: boolean }) {
  return (
    <div
      tabIndex={0}
      {...props}
      className={cx(
        "records-viewport isolate min-w-0 flex-auto overflow-auto overscroll-contain focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brio-focus",
        // The row count must not contribute to the surrounding layout's minimum height.
        fill && "min-h-24 [contain:size]",
        className,
      )}
    />
  );
}
