import { useState, type FormEvent } from "react";
import { Settings2 } from "lucide-react";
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
import { directorySelectionSummary } from "../../selectionSummary";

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
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              <span className="pr-2 text-sm text-brio-muted" aria-live="polite">
                {directorySelectionSummary(picked.length, scope.users.length)}
              </span>
              <Button
                variant="ghost"
                disabled={!picked.length}
                onClick={() => setSelection({ all: false, ids: [] })}
              >
                Clear selection
              </Button>
              <Button
                variant="primary"
                icon={<Settings2 className="size-4" />}
                disabled={!picked.length}
                onClick={openSetup}
              >
                Set up vacation
              </Button>
            </div>
          </div>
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
        title="Vacation setup"
        description={user ? fullName(user) : "Set up time away for the selected employees."}
        width="max-w-2xl"
        bodyScroll={false}
        footer={
          <>
            <span className="self-center pr-2 text-sm text-brio-muted" aria-live="polite">
              {directorySelectionSummary(picked.length, scope.users.length)}
            </span>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="vacation-form" variant="primary">
              Save setup
            </Button>
          </>
        }
      >
        <form id="vacation-form" onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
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
            <Field label="Save received mail to" required>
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
          </div>
          <Field label="Custom message" required>
            <Textarea
              value={draft.message}
              onChange={(event) => editDraft("message", event.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full resize-none"
              placeholder="Thank you for your email. I am away until…"
            />
          </Field>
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
          {error && (
            <p role="alert" className="text-sm leading-5 text-brio-danger-ink">
              {error}
            </p>
          )}
          <p className="text-xs leading-5 text-brio-muted">
            Saved in this demo only. Workspace automation requires a verified backend.
          </p>
        </form>
      </Modal>
    </>
  );
}
