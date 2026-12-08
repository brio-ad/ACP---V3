import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, Upload, UsersRound, X } from "lucide-react";
import { useCustomer, useStore, type AccessGrant, type AccessRole } from "../store";
import { UserTable } from "../components/UserTable";
import { RecordsHeading } from "../components/RecordsTable";
import { parseRecipientCsv } from "../recipientCsv";
import { Badge, Button, Card, EmptyState, IconButton, Modal, Select, cx } from "../components/ui";
import { Field, FieldError, FieldGroup, FieldLabel } from "../components/ui/field";
import { Input } from "../components/ui/input";

const roleLabel: Record<AccessRole, string> = { "super-admin": "Super Admin", admin: "Admin" };

export function UserManagementPage() {
  const {
    agent,
    data,
    accessGrants,
    grantAccess,
    grantAccessBulk,
    updateAccessRole,
    removeAccess,
    toast,
  } = useStore();
  const scope = useCustomer(data.customers[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [query, setQuery] = useState("");
  const [resultsOpen, setResultsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [role, setRole] = useState<AccessRole>("admin");
  const [error, setError] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRole, setBulkRole] = useState<AccessRole>("admin");
  const [bulkFile, setBulkFile] = useState("");
  const [bulkResult, setBulkResult] = useState<ReturnType<typeof parseRecipientCsv> | null>(null);
  const [bulkError, setBulkError] = useState("");
  const [editing, setEditing] = useState<AccessGrant | null>(null);
  const [editRole, setEditRole] = useState<AccessRole>("admin");
  const [editError, setEditError] = useState("");
  const [removing, setRemoving] = useState<AccessGrant | null>(null);
  const [removeError, setRemoveError] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId() + "-directory-results";
  const canManage = accessGrants.some(
    (grant) => grant.email === agent?.email.toLowerCase() && grant.role === "super-admin",
  );
  const byEmail = useMemo(
    () => new Map(accessGrants.map((grant) => [grant.email, grant])),
    [accessGrants],
  );
  const available = useMemo(() => {
    return scope.users
      .filter((user) => user.status === "active" && !byEmail.has(user.email.toLowerCase()))
      .sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`));
  }, [scope.users, byEmail]);
  const grantedUsers = useMemo(
    () => scope.users.filter((user) => byEmail.has(user.email.toLowerCase())),
    [scope.users, byEmail],
  );
  const selectedUser = scope.users.find((user) => user.id === userId);
  const term = query.trim().toLowerCase();
  const matches = available.filter(
    (user) =>
      !term || `${user.firstName} ${user.lastName} ${user.email}`.toLowerCase().includes(term),
  );
  const shownMatches = matches.slice(0, 8);

  function selectUser(id: string) {
    setUserId(id);
    setQuery("");
    setResultsOpen(false);
    setActiveIndex(-1);
    setError("");
  }

  function close() {
    setOpen(false);
    setError("");
    setUserId("");
    setQuery("");
    setResultsOpen(false);
    setActiveIndex(-1);
    setRole("admin");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!userId) return setError("Choose a user from the Workspace directory.");
    const result = grantAccess(userId, role);
    if (result === "duplicate") return setError("This user already has ACP access.");
    if (result === "invalid-user")
      return setError("Choose an active directory user and try again.");
    if (result === "forbidden") return setError("Only a Super Admin can grant ACP access.");
    close();
    toast(`${roleLabel[role]} access added in the local ACP preview.`, "info");
  }

  function closeBulk() {
    setBulkOpen(false);
    setBulkRole("admin");
    setBulkFile("");
    setBulkResult(null);
    setBulkError("");
  }

  async function readBulkFile(file: File | null) {
    setBulkFile(file?.name ?? "");
    setBulkResult(null);
    setBulkError("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setBulkError("Choose a CSV file.");
      return;
    }
    try {
      const eligible = new Map(available.map((user) => [user.email.toLowerCase(), user.id]));
      const directory = new Set(scope.users.map((user) => user.email.toLowerCase()));
      setBulkResult(parseRecipientCsv(await file.text(), eligible, directory));
    } catch (cause) {
      setBulkError(cause instanceof Error ? cause.message : "Could not read the CSV file.");
    }
  }

  function submitBulk(event: FormEvent) {
    event.preventDefault();
    if (!bulkResult?.ids.length) {
      setBulkError("The CSV has no eligible directory users to grant access.");
      return;
    }
    const result = grantAccessBulk(bulkResult.ids, bulkRole);
    if (result === "forbidden") {
      setBulkError("Only a Super Admin can grant ACP access.");
      return;
    }
    closeBulk();
    toast(
      `${result.granted} ${result.granted === 1 ? "user" : "users"} granted ${roleLabel[bulkRole]} access${result.skipped ? ` · ${result.skipped} skipped` : ""} in the local ACP preview.`,
      "info",
    );
  }

  function saveRole(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const result = updateAccessRole(editing.email, editRole);
    if (result === "forbidden") return setEditError("Only a Super Admin can edit ACP access.");
    if (result === "protected")
      return setEditError("You cannot change your own access or the last Super Admin.");
    if (result === "missing") return setEditError("This user's access is no longer available.");
    setEditing(null);
    if (result === "updated")
      toast(`${editing.name} is now ${roleLabel[editRole]} in the local ACP preview.`, "info");
  }

  function confirmRemoval() {
    if (!removing) return;
    const result = removeAccess(removing.email);
    if (result === "forbidden") return setRemoveError("Only a Super Admin can remove ACP access.");
    if (result === "protected")
      return setRemoveError("You cannot remove your own access or the last Super Admin.");
    if (result === "missing") return setRemoveError("This user's access is no longer available.");
    setRemoving(null);
    toast(`Removed ACP access for ${removing.name} in the local preview.`, "info");
  }

  if (!scope.customer) {
    return (
      <Card className="flex flex-1 flex-col justify-center">
        <EmptyState
          icon={<UsersRound className="size-5" />}
          title="Workspace unavailable"
          description="Connect or preview a Workspace to manage ACP access."
        />
      </Card>
    );
  }

  return (
    <div className="flex min-h-min min-w-0 flex-1 flex-col">
      <UserTable
        users={grantedUsers}
        toolbarHeading={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <RecordsHeading
              title="Users with ACP access"
              description={`${grantedUsers.length.toLocaleString()} of ${scope.users.length.toLocaleString()} directory users have access.`}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                icon={<Upload className="size-4" />}
                disabled={!canManage}
                title={!canManage ? "Only a Super Admin can add ACP users" : undefined}
                onClick={() => setBulkOpen(true)}
              >
                Upload CSV
              </Button>
              <Button
                variant="primary"
                icon={<Plus className="size-4" />}
                disabled={!canManage}
                title={!canManage ? "Only a Super Admin can add ACP users" : undefined}
                onClick={() => setOpen(true)}
              >
                Add user
              </Button>
            </div>
          </div>
        }
        tableLabel="Users with ACP access"
        searchLabel="Search users with ACP access"
        paginationLabel="ACP access pagination"
        extraColumns={[
          {
            header: "ACP role",
            render: (user) => {
              const grant = byEmail.get(user.email.toLowerCase());
              return grant ? <Badge tone="slate">{roleLabel[grant.role]}</Badge> : null;
            },
          },
        ]}
        rowAction={(user) => {
          const grant = byEmail.get(user.email.toLowerCase());
          if (!grant) return null;
          const self = grant.email === agent?.email.toLowerCase();
          return (
            <div className="flex justify-end gap-1">
              <IconButton
                label={`Edit access for ${grant.name}`}
                disabled={!canManage || self}
                title={
                  self
                    ? "You cannot edit your own access"
                    : !canManage
                      ? "Only a Super Admin can edit access"
                      : undefined
                }
                onClick={() => {
                  setEditing(grant);
                  setEditRole(grant.role);
                  setEditError("");
                }}
              >
                <Pencil className="size-4" />
              </IconButton>
              <IconButton
                label={`Remove access for ${grant.name}`}
                disabled={!canManage || self}
                title={
                  self
                    ? "You cannot remove your own access"
                    : !canManage
                      ? "Only a Super Admin can remove access"
                      : undefined
                }
                onClick={() => {
                  setRemoving(grant);
                  setRemoveError("");
                }}
              >
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          );
        }}
        emptyTitle="No ACP access granted"
        emptyDescription="Add a directory user or upload a CSV to grant access."
      />

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit ACP access"
        footer={
          <>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="edit-access-form" variant="primary">
              Save role
            </Button>
          </>
        }
      >
        <form id="edit-access-form" onSubmit={saveRole}>
          <FieldGroup>
            <p className="text-sm text-brio-muted">
              {editing?.name} · {editing?.email}
            </p>
            <Field data-invalid={Boolean(editError)}>
              <FieldLabel htmlFor="edit-access-role">ACP role</FieldLabel>
              <Select
                id="edit-access-role"
                value={editRole}
                onChange={(event) => {
                  setEditRole(event.target.value as AccessRole);
                  setEditError("");
                }}
              >
                <option value="admin">Admin</option>
                <option value="super-admin">Super Admin</option>
              </Select>
              {editError && <FieldError>{editError}</FieldError>}
            </Field>
          </FieldGroup>
        </form>
      </Modal>

      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove ACP access?"
        footer={
          <>
            <Button onClick={() => setRemoving(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmRemoval}>
              Remove access
            </Button>
          </>
        }
      >
        <p className="text-sm text-brio-muted">
          <strong className="text-brio-ink">{removing?.name}</strong> will lose access to ACP in
          this local preview. Their Workspace directory account remains available.
        </p>
        {removeError && (
          <p role="alert" className="mt-3 text-sm text-brio-danger-ink">
            {removeError}
          </p>
        )}
      </Modal>

      <Modal
        open={bulkOpen}
        onClose={closeBulk}
        title="Grant access from CSV"
        footer={
          <>
            <Button onClick={closeBulk}>Cancel</Button>
            <Button
              type="submit"
              form="bulk-grant-form"
              variant="primary"
              disabled={!bulkResult?.ids.length}
            >
              Grant {bulkResult?.ids.length ?? 0} users
            </Button>
          </>
        }
      >
        <form id="bulk-grant-form" onSubmit={submitBulk} noValidate>
          <FieldGroup>
            <Field data-invalid={Boolean(bulkError)}>
              <FieldLabel htmlFor="access-csv">CSV file</FieldLabel>
              <Input
                id="access-csv"
                type="file"
                accept=".csv,text/csv"
                aria-invalid={Boolean(bulkError)}
                onChange={(event) => void readBulkFile(event.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-brio-muted">
                Include an email column, or one email address per line. Only active Workspace
                directory users without ACP access can be added.
              </p>
              {bulkError && <FieldError>{bulkError}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="bulk-access-role">Role for imported users</FieldLabel>
              <Select
                id="bulk-access-role"
                value={bulkRole}
                onChange={(event) => setBulkRole(event.target.value as AccessRole)}
              >
                <option value="admin">Admin</option>
                <option value="super-admin">Super Admin</option>
              </Select>
            </Field>
            {bulkResult && (
              <div className="rounded-brio-control bg-brio-hover p-3 text-sm" role="status">
                <p className="font-medium">
                  {bulkFile}: {bulkResult.ids.length} ready to grant access
                </p>
                <p className="mt-1 text-brio-muted">
                  {bulkResult.ineligible.length} already granted or inactive ·{" "}
                  {bulkResult.unmatched.length} not in directory · {bulkResult.invalid} invalid ·{" "}
                  {bulkResult.duplicates} repeated
                </p>
              </div>
            )}
          </FieldGroup>
        </form>
      </Modal>

      <Modal
        open={open}
        onClose={close}
        title="Add ACP user"
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" form="grant-access-form" variant="primary">
              Grant access
            </Button>
          </>
        }
      >
        <form id="grant-access-form" onSubmit={submit} noValidate>
          <FieldGroup>
            <Field data-invalid={Boolean(error)}>
              <FieldLabel htmlFor="access-user">
                Directory user <span className="text-brio-danger-ink">*</span>
              </FieldLabel>
              <Input
                ref={searchRef}
                id="access-user"
                data-dialog-autofocus
                type="search"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={resultsOpen}
                aria-controls={resultsOpen ? listId : undefined}
                aria-activedescendant={
                  resultsOpen && activeIndex >= 0 && shownMatches[activeIndex]
                    ? `${listId}-${activeIndex}`
                    : undefined
                }
                aria-invalid={Boolean(error)}
                autoComplete="off"
                value={query}
                placeholder="Search by name or email"
                onFocus={() => setResultsOpen(true)}
                onClick={() => setResultsOpen(true)}
                onBlur={() =>
                  requestAnimationFrame(() => {
                    if (document.activeElement !== searchRef.current) {
                      setResultsOpen(false);
                      setActiveIndex(-1);
                    }
                  })
                }
                onChange={(event) => {
                  setQuery(event.target.value);
                  setResultsOpen(true);
                  setActiveIndex(-1);
                  setError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && resultsOpen) {
                    event.preventDefault();
                    event.stopPropagation();
                    setResultsOpen(false);
                    setActiveIndex(-1);
                    return;
                  }
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    setResultsOpen(true);
                    setActiveIndex((current) =>
                      event.key === "ArrowDown"
                        ? Math.min(current + 1, shownMatches.length - 1)
                        : current < 0
                          ? shownMatches.length - 1
                          : Math.max(0, current - 1),
                    );
                  } else if (event.key === "Enter" && resultsOpen && shownMatches.length) {
                    event.preventDefault();
                    selectUser(shownMatches[activeIndex >= 0 ? activeIndex : 0].id);
                  }
                }}
              />
              {resultsOpen && (
                <ul
                  id={listId}
                  role="listbox"
                  aria-label="Directory users"
                  className="mt-2 max-h-48 overflow-y-auto rounded-brio-control border border-brio-border bg-brio-surface p-1"
                >
                  {shownMatches.map((user, index) => (
                    <li
                      key={user.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectUser(user.id)}
                      className={cx(
                        "cursor-pointer rounded-brio-control px-3 py-2 hover:bg-brio-hover",
                        index === activeIndex && "bg-brio-hover",
                      )}
                    >
                      <span className="block text-sm font-medium text-brio-ink">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="block text-xs text-brio-muted">{user.email}</span>
                    </li>
                  ))}
                  {!shownMatches.length && (
                    <li className="px-3 py-2 text-sm text-brio-muted">No matching users</li>
                  )}
                  {matches.length > shownMatches.length && (
                    <li className="px-3 py-2 text-xs text-brio-muted">
                      Keep typing to narrow the results.
                    </li>
                  )}
                </ul>
              )}
              {selectedUser && (
                <div className="mt-2 inline-flex max-w-full self-start items-center gap-2 rounded-full border border-brio-border bg-brio-hover py-1 pr-1 pl-3 text-sm">
                  <span className="min-w-0 truncate" title={selectedUser.email}>
                    {selectedUser.firstName} {selectedUser.lastName} · {selectedUser.email}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${selectedUser.firstName} ${selectedUser.lastName}`}
                    onClick={() => {
                      setUserId("");
                      setQuery("");
                      setResultsOpen(true);
                      setError("");
                      requestAnimationFrame(() => searchRef.current?.focus());
                    }}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-brio-muted hover:bg-brio-subtle hover:text-brio-ink focus-visible:outline-2 focus-visible:outline-brio-focus"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
              )}
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="access-role">
                Role <span className="text-brio-danger-ink">*</span>
              </FieldLabel>
              <Select
                id="access-role"
                value={role}
                onChange={(event) => setRole(event.target.value as AccessRole)}
              >
                <option value="admin">Admin</option>
                <option value="super-admin">Super Admin</option>
              </Select>
            </Field>
          </FieldGroup>
        </form>
      </Modal>
    </div>
  );
}
