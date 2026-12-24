import type { ReactNode } from "react";
import { Plus, X } from "lucide-react";
import type { AssignmentTarget, TargetType } from "../groupsSpaces";
import { Badge, Button, IconButton } from "./ui";
export function TargetPanel({
  type,
  title,
  icon,
  targets,
  emptyText,
  addLabel,
  removeLabel,
  describedBy,
  requiredIds = [],
  onAdd,
  onRemove,
}: {
  type: TargetType;
  title: string;
  icon: ReactNode;
  targets: AssignmentTarget[];
  emptyText: string;
  addLabel: string;
  removeLabel: (name: string) => string;
  describedBy?: string;
  requiredIds?: string[];
  onAdd: () => void;
  onRemove: (id: string) => void;
}) {
  const isGroup = type === "group";
  return (
    <div className="@container/target flex h-full min-w-0 flex-col rounded-brio-panel border border-brio-subtle">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brio-subtle bg-canvas/60 rounded-t-brio-panel px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden @min-[16rem]/target:inline-flex">{icon}</span>
          <h4 className="text-sm font-semibold text-brio-ink">{title}</h4>
          <Badge>{targets.length}</Badge>
        </div>
        <Button
          size="sm"
          className="px-2 @min-[22rem]/target:px-3"
          icon={<Plus className="size-4" />}
          aria-label={addLabel}
          aria-describedby={describedBy}
          data-add-groups={isGroup ? "" : undefined}
          data-add-spaces={isGroup ? undefined : ""}
          onClick={onAdd}
        >
          <span className="hidden @min-[22rem]/target:inline">{addLabel}</span>
          <span className="hidden @min-[19rem]/target:inline @min-[22rem]/target:hidden">Add</span>
        </Button>
      </div>
      {targets.length ? (
        <ul aria-label={title} className="divide-y divide-brio-subtle">
          {targets.map((target) => (
            <li
              key={target.id}
              className="flex min-w-0 items-center justify-between gap-3 px-4 py-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-brio-ink [overflow-wrap:anywhere]">
                  {target.name}
                </p>
                <p className="mt-0.5 text-xs text-brio-muted [overflow-wrap:anywhere]">
                  {target.detail}
                </p>
              </div>
              {requiredIds.includes(target.id) ? (
                <Badge>Required</Badge>
              ) : (
                <IconButton label={removeLabel(target.name)} onClick={() => onRemove(target.id)}>
                  <X className="size-4" />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="my-auto px-4 py-6 text-center text-sm text-brio-muted">{emptyText}</p>
      )}
    </div>
  );
}
