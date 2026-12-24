import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { AssignmentTarget, TargetType } from "../groupsSpaces";
import { Badge, Button, Modal, SearchInput, cx } from "./ui";

export function TargetPicker({
  open,
  onClose,
  type,
  catalog,
  selectedIds,
  matchedIds,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  type: TargetType;
  catalog: AssignmentTarget[];
  selectedIds: string[];
  matchedIds?: string[];
  onAdd: (ids: string[]) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setShowAll(false);
      setQuery("");
      setPicked([]);
    }
  }, [open]);

  const isGroup = type === "group";
  const title = isGroup ? "Add Google Groups" : "Add Google Chat Spaces";
  const description = isGroup
    ? "Choose groups from your Workspace directory."
    : "Choose Chat Spaces available in your Workspace.";
  const added = new Set(selectedIds);
  const newPicks = picked.filter((id) => !added.has(id));
  const newCount = newPicks.length;
  const noun = isGroup
    ? newCount === 1
      ? "group"
      : "groups"
    : newCount === 1
      ? "space"
      : "spaces";

  const term = query.trim().toLowerCase();
  const available =
    matchedIds && !showAll
      ? catalog.filter((t) => matchedIds.includes(t.id) || added.has(t.id))
      : catalog;
  const matches = term
    ? available.filter(
        (target) =>
          target.name.toLowerCase().includes(term) || target.detail.toLowerCase().includes(term),
      )
    : available;

  function toggle(id: string) {
    if (added.has(id)) return;
    setPicked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function confirm() {
    if (!newCount) return;
    onAdd(newPicks);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={
        matchedIds && !showAll
          ? "Showing matches for this employee. Select an item to add it."
          : description
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={newCount === 0} onClick={confirm}>
            Add {newCount} {noun}
          </Button>
        </>
      }
    >
      {matchedIds && (
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(event) => setShowAll(event.target.checked)}
          />
          Show all {isGroup ? "groups" : "spaces"} in this workspace
        </label>
      )}
      <SearchInput
        data-dialog-autofocus
        label={isGroup ? "Search groups" : "Search spaces"}
        placeholder={isGroup ? "Search by name or email" : "Search by name or description"}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.length ? (
        <ul
          aria-label={isGroup ? "Available groups" : "Available spaces"}
          className="mt-3 max-h-72 divide-y divide-brio-subtle overflow-y-auto overscroll-contain rounded-brio-control border border-brio-subtle bg-brio-surface"
        >
          {matches.map((target) => {
            const isAdded = added.has(target.id);
            const isChecked = isAdded || newPicks.includes(target.id);
            return (
              <li
                key={target.id}
                className={cx(
                  "transition-colors duration-150 ease-brio motion-reduce:transition-none",
                  isAdded ? "bg-canvas" : "group/option hover:bg-brio-hover",
                )}
              >
                <label
                  className={cx(
                    "flex min-w-0 items-start gap-3 px-3 py-3",
                    isAdded ? "cursor-not-allowed" : "cursor-pointer",
                  )}
                >
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    aria-label={target.name}
                    checked={isChecked}
                    disabled={isAdded}
                    onChange={() => toggle(target.id)}
                  />
                  <span
                    aria-hidden
                    className={cx(
                      "mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brio-focus motion-reduce:transition-none",
                      isChecked
                        ? "border-brio-primary-active bg-brio-primary text-brio-ink"
                        : "border-brio-border bg-brio-surface group-hover/option:border-brio-ink/40",
                      isAdded && "opacity-60",
                    )}
                  >
                    {isChecked && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={cx(
                          "text-sm font-medium [overflow-wrap:anywhere]",
                          isAdded ? "text-brio-muted" : "text-brio-ink",
                        )}
                      >
                        {target.name}
                      </span>
                      {isAdded && <Badge>Added</Badge>}
                    </span>
                    <span className="block text-xs text-brio-muted [overflow-wrap:anywhere]">
                      {target.detail}
                    </span>
                    <span className="mt-0.5 block text-xs text-brio-muted">
                      {target.members} members
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p
          role="status"
          className="mt-3 rounded-brio-control border border-brio-subtle bg-brio-surface px-3 py-6 text-center text-sm text-brio-muted"
        >
          {!term && matchedIds && !showAll
            ? "No matches. Show all to choose from the workspace."
            : isGroup
              ? "No groups match your search."
              : "No spaces match your search."}
        </p>
      )}
    </Modal>
  );
}
