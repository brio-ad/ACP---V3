import { useState, type FormEvent } from "react";
import { CalendarDays, Settings2 } from "lucide-react";
import {
  fullName,
  selectedUsers,
  type RecipientSelection,
  type VacationPlan,
  type VacationReason,
} from "../../data";
import { UserTable } from "../../components/UserTable";
import { RecordsHeading } from "../../components/RecordsTable";
import { Badge, Button, Field, Input, Modal, Select, Textarea } from "../../components/ui";
import { useStore, type CustomerScope } from "../../store";

const reasons: { value: VacationReason; label: string }[] = [
  { value: "vacation", label: "Vacation" },
  { value: "sick", label: "Sick leave" },
  { value: "optional-holiday", label: "Optional holiday" },
  { value: "other", label: "Other absence" },
];

type Draft = Pick<VacationPlan, "reason" | "message" | "from" | "to" | "folder">;
const blank: Draft = { reason: "vacation", message: "", from: "", to: "", folder: "" };

export function VacationTab({ scope }: { scope: CustomerScope }) {
  const { vacationPlans, saveVacationPlans, toast } = useStore();
  const [selection, setSelection] = useState<RecipientSelection>({ all: false, ids: [] });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState("");
  const picked = selectedUsers(selection, scope.users);
  const user = picked.length === 1 ? picked[0] : undefined;
  const planByUser = new Map(vacationPlans.map((plan) => [plan.userId, plan]));

  function editDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function openSetup() {
    if (!picked.length) return;
    const existing = user ? planByUser.get(user.id) : undefined;
    setDraft(
      existing
        ? {
            reason: existing.reason,
            message: existing.message,
            from: existing.from,
            to: existing.to,
            folder: existing.folder,
          }
        : blank,
    );
    setError("");
    setOpen(true);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!picked.length) return;
    if (!draft.message.trim() || !draft.from || !draft.to || !draft.folder) {
      setError("Complete the message, dates, and mailbox folder.");
      return;
    }
    if (draft.to < draft.from) {
      setError("The end date must be on or after the start date.");
      return;
    }
    const updatedAt = new Date().toISOString();
    saveVacationPlans(
      picked.map((entry) => ({
        ...draft,
        message: draft.message.trim(),
        userId: entry.id,
        updatedAt,
      })),
    );
    setOpen(false);
    toast(
      picked.length === 1
        ? `Vacation setup saved for ${fullName(picked[0])} in this demo.`
        : `Vacation setup saved for ${picked.length} employees in this demo.`,
      "info",
    );
  }

  return (
    <>
      <UserTable
        users={scope.users}
        selection={selection}
        onSelectionChange={setSelection}
        showAlphabetFilter
        limitSelectionTableHeight={false}
        tableLabel="Vacation directory"
        toolbarHeading={
          <div className="flex flex-wrap items-start justify-between gap-4">
            <RecordsHeading
              title="Vacation"
              description="Set up time away for one employee, a group, or the entire directory."
            />
            <Button
              variant="primary"
              icon={<Settings2 className="size-4" />}
              disabled={!picked.length}
              onClick={openSetup}
            >
              Set up vacation
            </Button>
          </div>
        }
        selectionBarClassName="border-b border-brio-subtle bg-canvas/70"
        heading={
          <div aria-live="polite">
            <p className="text-sm font-semibold text-brio-ink">Selected employees</p>
            <p className="mt-0.5 text-xs text-brio-muted">
              {picked.length} of {scope.users.length} employees selected
            </p>
          </div>
        }
        toolbarActions={
          <>
            <Button
              disabled={!scope.users.length || picked.length === scope.users.length}
              onClick={() => setSelection({ all: true, ids: [] })}
            >
              Select entire directory
            </Button>
            <Button
              variant="ghost"
              disabled={!picked.length}
              onClick={() => setSelection({ all: false, ids: [] })}
            >
              Clear selection
            </Button>
          </>
        }
        extraColumns={[
          {
            header: "Vacation setup",
            render: (entry) => {
              const plan = planByUser.get(entry.id);
              if (!plan) return <span className="text-brio-muted">Not set up</span>;
              const today = new Date().toLocaleDateString("en-CA");
              return (
                <Badge tone={plan.to < today ? "slate" : plan.from > today ? "blue" : "green"}>
                  {plan.to < today ? "Ended" : plan.from > today ? "Scheduled" : "Active"}
                </Badge>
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
        title={
          user
            ? `Vacation setup · ${fullName(user)}`
            : `Vacation setup · ${picked.length} employees`
        }
        width="max-w-xl"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="vacation-form" variant="primary">
              Save setup
            </Button>
          </>
        }
      >
        <form id="vacation-form" onSubmit={submit} className="space-y-5" noValidate>
          <div className="rounded-brio-panel border border-brio-subtle bg-canvas px-4 py-3">
            <p className="text-xs font-medium text-brio-muted">Applies to</p>
            <p className="mt-1 text-sm font-semibold text-brio-ink">
              {user ? fullName(user) : `${picked.length} employees`}
            </p>
            {picked.length > 1 && (
              <p className="mt-1 text-xs text-brio-muted">
                The same setup will be saved for every selected mailbox.
              </p>
            )}
          </div>
          <section className="space-y-4" aria-labelledby="vacation-reply-heading">
            <div>
              <h3 id="vacation-reply-heading" className="text-sm font-semibold text-brio-ink">
                Away message
              </h3>
              <p className="mt-1 text-xs text-brio-muted">
                Choose why the employee is away and write their reply.
              </p>
            </div>
            <Field label="Reason" required>
              <Select
                data-dialog-autofocus
                value={draft.reason}
                onChange={(event) => editDraft("reason", event.target.value as VacationReason)}
              >
                {reasons.map((reason) => (
                  <option key={reason.value} value={reason.value}>
                    {reason.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Custom message" required>
              <Textarea
                value={draft.message}
                onChange={(event) => editDraft("message", event.target.value)}
                rows={4}
                maxLength={2000}
                className="w-full resize-y"
                placeholder="Thank you for your email. I am away until…"
              />
            </Field>
          </section>
          <section
            className="space-y-4 border-t border-brio-subtle pt-5"
            aria-labelledby="vacation-period-heading"
          >
            <div>
              <h3 id="vacation-period-heading" className="text-sm font-semibold text-brio-ink">
                Time away
              </h3>
              <p className="mt-1 text-xs text-brio-muted">
                Set the first and last day of the absence.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="From" required>
                <Input
                  type="date"
                  value={draft.from}
                  onChange={(event) => editDraft("from", event.target.value)}
                  className="w-full"
                />
              </Field>
              <Field label="To" required>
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
          <section
            className="space-y-4 border-t border-brio-subtle pt-5"
            aria-labelledby="vacation-mail-heading"
          >
            <div>
              <h3 id="vacation-mail-heading" className="text-sm font-semibold text-brio-ink">
                Mail handling
              </h3>
              <p className="mt-1 text-xs text-brio-muted">
                Choose where messages received during the absence should be collected.
              </p>
            </div>
            <Field label="Save received mail to" required hint="Demo mailbox folders">
              <Select
                value={draft.folder}
                onChange={(event) => editDraft("folder", event.target.value)}
              >
                <option value="">Select folder</option>
                <option value="Vacation mail">Vacation mail</option>
                <option value="Follow up">Follow up</option>
                <option value="Inbox">Inbox</option>
              </Select>
            </Field>
          </section>
          {error && (
            <p role="alert" className="text-sm text-brio-danger-ink">
              {error}
            </p>
          )}
          <div className="flex gap-2 rounded-brio-panel border border-brio-border bg-brio-hover p-3 text-xs leading-5 text-brio-muted">
            <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              This preview saves the setup locally. Automatic replies and moving received mail
              require a verified Workspace backend.
            </span>
          </div>
        </form>
      </Modal>
    </>
  );
}
