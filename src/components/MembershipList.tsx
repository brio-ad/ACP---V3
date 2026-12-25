import { useState } from "react";
import { UsersRound, MessagesSquare } from "lucide-react";
import { GROUP_CATALOG, SPACE_CATALOG, type TargetType } from "../groupsSpaces";
import { SearchInput } from "./ui";

export function MembershipList({
  type,
  selected,
  suggested,
  onToggle,
}: {
  type: TargetType;
  selected: string[];
  suggested?: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const groups = type === "group";
  const title = groups ? "Google Groups" : "Google Chat Spaces";
  const Icon = groups ? UsersRound : MessagesSquare;
  const catalog = groups ? GROUP_CATALOG : SPACE_CATALOG;
  const placeholder = groups ? "Search groups" : "Search spaces";
  const term = search.trim().toLowerCase();
  const items = catalog.filter((item) =>
    (item.name + " " + item.detail).toLowerCase().includes(term),
  );
  if (suggested)
    items.sort(
      (a, b) =>
        Number(suggested.has(b.id)) - Number(suggested.has(a.id)) || a.name.localeCompare(b.name),
    );
  return (
    <div className="min-w-0 overflow-hidden rounded-brio-panel border border-brio-subtle">
      <div className="space-y-3 border-b border-brio-subtle bg-canvas/60 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <Icon aria-hidden className="size-4 text-brio-muted" />
            {title}
          </h4>
          <span className="text-xs tabular-nums text-brio-muted" aria-live="polite">
            {selected.length} of {catalog.length} selected
          </span>
        </div>
        <SearchInput
          label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full [&_input]:placeholder:text-brio-muted!"
        />
      </div>
      <ul aria-label={title} className="max-h-80 divide-y divide-brio-subtle overflow-y-auto">
        {items.map((item) => (
          <li key={item.id}>
            <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-brio-hover has-checked:bg-brio-primary/10">
              <input
                type="checkbox"
                aria-label={item.name}
                checked={selected.includes(item.id)}
                onChange={() => onToggle(item.id)}
                className="size-4 shrink-0 accent-brio-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus"
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <span className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
                  {item.name}
                  {suggested?.has(item.id) && (
                    <span className="text-xs font-normal text-brio-muted">Suggested</span>
                  )}
                </span>
                <span className="block text-xs text-brio-muted">{item.detail}</span>
              </span>
            </label>
          </li>
        ))}
        {!items.length && (
          <li className="p-4 text-sm text-brio-muted">No matches. Try a different search.</li>
        )}
      </ul>
    </div>
  );
}
