import { useId, useState } from "react";
import { MessagesSquare, Users } from "lucide-react";
import { Button, SearchInput, cx } from "./ui";
import { GROUP_CATALOG, SPACE_CATALOG, type TargetType } from "../groupsSpaces";

const catalogs = [
  { type: "group", kind: "Group", title: "Groups", Icon: Users, items: GROUP_CATALOG },
  {
    type: "space",
    kind: "Chat space",
    title: "Chat spaces",
    Icon: MessagesSquare,
    items: SPACE_CATALOG,
  },
] as const;

const sharedNames = new Set(
  GROUP_CATALOG.filter((group) => SPACE_CATALOG.some((space) => space.name === group.name)).map(
    (group) => group.name,
  ),
);

export function MembershipChecklist({
  departmentIds,
  roleIds,
  selected,
  description,
  fillHeight = false,
  onChange,
  onReset,
}: {
  departmentIds?: Set<string>;
  roleIds?: Set<string>;
  selected: Set<string>;
  description: string;
  fillHeight?: boolean;
  onChange: (type: TargetType, id: string, checked: boolean) => void;
  onReset?: () => void;
}) {
  const heading = useId();
  const [search, setSearch] = useState("");
  const [selectedOnly, setSelectedOnly] = useState(false);
  const query = search.trim().toLowerCase();

  return (
    <section
      aria-labelledby={heading}
      className={cx(
        "min-w-0",
        fillHeight &&
          "@min-[42rem]:flex @min-[42rem]:min-h-64 @min-[42rem]:flex-1 @min-[42rem]:flex-col",
      )}
    >
      <div className="mb-3 flex shrink-0 flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id={heading} className="text-base font-semibold">
            Groups and chat spaces
          </h3>
          <p className="mt-1 text-sm text-brio-muted">{description}</p>
        </div>
        {onReset && (
          <Button variant="ghost" onClick={onReset}>
            Reset selection
          </Button>
        )}
      </div>
      <div
        className={cx(
          "overflow-hidden rounded-brio-panel border border-brio-subtle",
          fillHeight &&
            "@min-[42rem]:flex @min-[42rem]:min-h-48 @min-[42rem]:flex-1 @min-[42rem]:flex-col",
        )}
      >
        <div className="records-toolbar flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
          <SearchInput
            label="Search groups and chat spaces"
            placeholder="Search groups and chat spaces"
            className="min-w-0 flex-1 basis-52"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-brio-primary"
              checked={selectedOnly}
              onChange={(e) => setSelectedOnly(e.target.checked)}
            />
            Selected only
          </label>
        </div>
        <div
          className={cx(
            "grid grid-cols-1 divide-y divide-brio-subtle @min-[42rem]:grid-cols-2 @min-[42rem]:divide-x @min-[42rem]:divide-y-0",
            fillHeight &&
              "@min-[42rem]:min-h-0 @min-[42rem]:flex-1 @min-[42rem]:grid-rows-[minmax(0,1fr)]",
          )}
        >
          {catalogs.map(({ title, kind, type, Icon, items }) => {
            const matches = items.filter(
              (item) =>
                (!selectedOnly || selected.has(item.id)) &&
                (item.name + " " + item.detail).toLowerCase().includes(query),
            );
            return (
              <div
                key={type}
                role="group"
                aria-label={title}
                className={cx(
                  "min-w-0",
                  fillHeight && "@min-[42rem]:flex @min-[42rem]:min-h-0 @min-[42rem]:flex-col",
                )}
              >
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-brio-subtle bg-brio-hover px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-2 font-semibold">
                    <Icon className="size-4 text-brio-muted" aria-hidden />
                    {title}
                  </span>
                  <span className="text-xs text-brio-muted">
                    {items.filter((item) => selected.has(item.id)).length} selected
                  </span>
                </div>
                {matches.length ? (
                  <div
                    className={cx(
                      "grid max-h-64 auto-rows-min grid-cols-1 overflow-auto overscroll-contain @[65rem]:grid-cols-2",
                      fillHeight &&
                        "@min-[42rem]:min-h-0 @min-[42rem]:max-h-none @min-[42rem]:flex-1",
                    )}
                  >
                    {matches.map(({ id, name, detail }) => {
                      const displayName = sharedNames.has(name) ? name + " (" + kind + ")" : name;
                      const source = roleIds?.has(id)
                        ? "Role rule"
                        : departmentIds?.has(id)
                          ? "Department default"
                          : undefined;
                      return (
                        <label
                          key={id}
                          title={detail}
                          className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 border-b border-brio-subtle px-4 py-2 text-sm hover:bg-brio-hover has-checked:bg-brio-primary/10 @[65rem]:odd:border-r"
                        >
                          <input
                            type="checkbox"
                            aria-label={displayName}
                            checked={selected.has(id)}
                            className="size-4 shrink-0 cursor-pointer accent-brio-primary focus-visible:outline-2 focus-visible:outline-brio-focus"
                            onChange={(event) => onChange(type, id, event.target.checked)}
                          />
                          <span className="min-w-0 break-words">
                            <span className={selected.has(id) ? "font-medium" : undefined}>
                              {name}
                            </span>
                            {source && (
                              <span className="block text-xs text-brio-muted">{source}</span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-4 py-5 text-sm text-brio-muted">
                    {query ? "No matches found." : "Nothing selected."}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
