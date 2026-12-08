import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { fullName, type ForwardingPlan, type RecipientSelection } from "../../data";
import { UserTable } from "../../components/UserTable";
import { RecordsHeading } from "../../components/RecordsTable";
import { Badge, Button, Field, Input, Modal, Select } from "../../components/ui";
import { useStore, type CustomerScope } from "../../store";

type Draft = Pick<ForwardingPlan, "recipientId" | "from" | "to">;
const blank: Draft = { recipientId: "", from: "", to: "" };

export function ForwardingTab({ scope }: { scope: CustomerScope }) {
  const { forwardingPlans, saveForwardingPlan, toast } = useStore();
  const [selection, setSelection] = useState<RecipientSelection>({ all: false, ids: [] });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank);
  const [recipientSearch, setRecipientSearch] = useState("");
  const [error, setError] = useState("");
  const user = scope.users.find((item) => item.id === selection.ids[0]);
  const byUser = new Map(forwardingPlans.map((plan) => [plan.userId, plan]));
  const byId = new Map(scope.users.map((entry) => [entry.id, entry]));
  const recipients = scope.users
    .filter((entry) => entry.status === "active" && entry.id !== user?.id)
    .filter((entry) =>
      `${fullName(entry)} ${entry.email}`
        .toLowerCase()
        .includes(recipientSearch.trim().toLowerCase()),
    )
    .sort((a, b) => fullName(a).localeCompare(fullName(b)));

  function editDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function openSetup() {
    if (!user) return;
    const plan = byUser.get(user.id);
    setDraft(plan ? { recipientId: plan.recipientId, from: plan.from, to: plan.to } : blank);
    setRecipientSearch("");
    setError("");
    setOpen(true);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    if (!draft.recipientId || !draft.from || !draft.to) {
      setError("Choose a recipient and enter the start and end dates.");
      return;
    }
    if (draft.to < draft.from) {
      setError("The end date must be on or after the start date.");
      return;
    }
    const recipient = byId.get(draft.recipientId);
    if (!recipient || recipient.id === user.id || recipient.status !== "active") {
      setError("Choose another active employee as the forwarding recipient.");
      return;
    }
    saveForwardingPlan({ ...draft, userId: user.id, updatedAt: new Date().toISOString() });
    setOpen(false);
    toast(`Forwarding setup saved for ${fullName(user)} in this demo.`, "info");
  }

  return (
    <>
      <UserTable
        users={scope.users}
        selection={selection}
        onSelectionChange={setSelection}
        singleSelection
        showAlphabetFilter
        limitSelectionTableHeight={false}
        tableLabel="Forwarding directory"
        toolbarHeading={
          <div className="flex flex-wrap items-start justify-between gap-4">
            <RecordsHeading
              title="Email forwarding"
              description="Choose an employee, recipient, and forwarding period."
            />
            <Button
              variant="primary"
              icon={<Send className="size-4" />}
              disabled={!user}
              onClick={openSetup}
            >
              Set up forwarding
            </Button>
          </div>
        }
        selectionBarClassName="border-b border-brio-subtle bg-canvas/70"
        heading={
          <div aria-live="polite">
            <p className="text-sm font-semibold text-brio-ink">Selected employee</p>
            <p className="mt-0.5 text-xs text-brio-muted">
              {user ? fullName(user) : "Select an employee to continue"}
            </p>
          </div>
        }
        toolbarActions={
          <Button
            variant="ghost"
            disabled={!user}
            onClick={() => setSelection({ all: false, ids: [] })}
          >
            Clear selection
          </Button>
        }
        extraColumns={[
          {
            header: "Forwarding setup",
            render: (entry) => {
              const plan = byUser.get(entry.id);
              if (!plan) return <span className="text-brio-muted">Not set up</span>;
              const today = new Date().toLocaleDateString("en-CA");
              return (
                <div className="flex flex-col items-start gap-1">
                  <Badge tone={plan.to < today ? "slate" : plan.from > today ? "blue" : "green"}>
                    {plan.to < today ? "Ended" : plan.from > today ? "Scheduled" : "Active"}
                  </Badge>
                  <span
                    className="max-w-48 truncate text-xs text-brio-muted"
                    title={byId.get(plan.recipientId)?.email}
                  >
                    {byId.get(plan.recipientId)?.email ?? "Recipient unavailable"}
                  </span>
                </div>
              );
            },
          },
        ]}
        emptyTitle="No employees available"
        emptyDescription="Employees will appear when the Workspace directory is available."
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={user ? `Forwarding setup · ${fullName(user)}` : "Forwarding setup"}
        width="max-w-xl"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="forwarding-form" variant="primary">
              Save setup
            </Button>
          </>
        }
      >
        <form id="forwarding-form" onSubmit={submit} className="space-y-5" noValidate>
          <section className="space-y-4" aria-labelledby="forwarding-route-heading">
            <div>
              <h3 id="forwarding-route-heading" className="text-sm font-semibold text-brio-ink">
                Mail routing
              </h3>
              <p className="mt-1 text-xs text-brio-muted">
                Choose the employee who will receive mail from this mailbox.
              </p>
            </div>
            <Field label="Forward from">
              <Input value={user?.email ?? ""} readOnly className="w-full" />
            </Field>
            <Field label="Find recipient" hint="Search active employees by name or email.">
              <Input
                data-dialog-autofocus
                type="search"
                value={recipientSearch}
                onChange={(event) => {
                  setRecipientSearch(event.target.value);
                  editDraft("recipientId", "");
                }}
                placeholder="Search recipient"
                className="w-full"
              />
            </Field>
            <Field label="Forward to" required>
              <Select
                value={draft.recipientId}
                onChange={(event) => editDraft("recipientId", event.target.value)}
                className="w-full"
              >
                <option value="">Select recipient</option>
                {recipients.map((recipient) => (
                  <option key={recipient.id} value={recipient.id}>
                    {fullName(recipient)} · {recipient.email}
                  </option>
                ))}
              </Select>
            </Field>
            {recipientSearch && !recipients.length && (
              <p className="text-xs text-brio-muted">No active employees match this search.</p>
            )}
          </section>
          <section
            className="space-y-4 border-t border-brio-subtle pt-5"
            aria-labelledby="forwarding-period-heading"
          >
            <div>
              <h3 id="forwarding-period-heading" className="text-sm font-semibold text-brio-ink">
                Forwarding period
              </h3>
              <p className="mt-1 text-xs text-brio-muted">
                Set when this forwarding setup should start and end.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start date" required>
                <Input
                  type="date"
                  value={draft.from}
                  onChange={(event) => editDraft("from", event.target.value)}
                  className="w-full"
                />
              </Field>
              <Field label="End date" required>
                <Input
                  type="date"
                  value={draft.to}
                  min={draft.from || undefined}
                  onChange={(event) => editDraft("to", event.target.value)}
                  className="w-full"
                />
              </Field>
            </div>
          </section>
          {error && (
            <p role="alert" className="text-sm text-brio-danger-ink">
              {error}
            </p>
          )}
          <div className="rounded-brio-panel border border-brio-border bg-brio-hover p-3 text-xs leading-5 text-brio-muted">
            This preview saves the setup locally. Forwarding actual mail requires a verified
            Workspace backend.
          </div>
        </form>
      </Modal>
    </>
  );
}
