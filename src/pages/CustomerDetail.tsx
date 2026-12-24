import { useState } from "react";
import { AddEmployeeModal } from "./AddEmployeeModal";
import type { DirectoryUser } from "../data";
import { AlertTriangle, Plus, PlugZap, Pencil, Trash2 } from "lucide-react";
import { useCustomer, useStore, WORKSPACE_ID, type CustomerTab } from "../store";
import { Button, Card, EmptyState, IconButton, Modal } from "../components/ui";
import { SignaturesTab } from "./tabs/SignaturesTab";
import { DelegatesTab } from "./tabs/DelegatesTab";
import { HistoryTab } from "./tabs/HistoryTab";
import { EmailRecallDirectory } from "./EmailRecallDirectory";
import { EmailRecallUser } from "./EmailRecallUser";
import { AddContactTab } from "./tabs/AddContactTab";
import { UserTable, employeeName } from "../components/UserTable";
import { VacationTab } from "./tabs/VacationTab";
import { ForwardingTab } from "./tabs/ForwardingTab";

export function CustomerDetailPage({
  id,
  tab = "directory",
  logId,
  recallUserId,
  recallMessageId,
}: {
  id: string;
  tab?: CustomerTab;
  logId?: string;
  recallUserId?: string;
  recallMessageId?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<DirectoryUser | null>(null);
  const [removing, setRemoving] = useState<DirectoryUser | null>(null);
  const { navigate, deleteEmployee, agent, accessGrants, toast } = useStore();
  const scope = useCustomer(id);
  const { customer, users } = scope;

  if (!customer)
    return (
      <div className="flex min-w-0 flex-1 flex-col">
        <Card className="flex flex-1 flex-col justify-center">
          <EmptyState
            icon={<AlertTriangle className="size-5" />}
            title="Workspace not found"
            description="It may have been removed."
            action={<Button onClick={() => navigate({ name: "setup" })}>Open setup</Button>}
          />
        </Card>
      </div>
    );

  if (tab === "email-recall" && recallUserId) {
    return (
      <EmailRecallUser
        key={recallUserId}
        userId={recallUserId}
        workspaceId={id}
        messageId={recallMessageId}
      />
    );
  }

  const ready = { ...scope, customer };

  return (
    <div className="flex min-h-min min-w-0 flex-1 flex-col">
      {tab === "directory" ? (
        <>
          {(adding || editing) && (
            <AddEmployeeModal
              employee={editing ?? undefined}
              onClose={() => {
                setAdding(false);
                setEditing(null);
              }}
            />
          )}
          {removing && (
            <Modal
              open
              title="Delete employee?"
              onClose={() => setRemoving(null)}
              footer={
                <>
                  <Button data-dialog-autofocus onClick={() => setRemoving(null)}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      deleteEmployee(removing.id);
                      toast(employeeName(removing) + " removed from the directory.");
                      setRemoving(null);
                    }}
                  >
                    Delete employee
                  </Button>
                </>
              }
            >
              <p className="font-semibold">{employeeName(removing)}</p>
              <p className="break-all text-brio-muted">{removing.email}</p>
              <p className="mt-3">
                This removes their profile, memberships, signature assignment and related mailbox
                settings from the demo directory. Activity history stays available. This cannot be
                undone.
              </p>
            </Modal>
          )}
          <UserTable
            users={users}
            directoryLayout
            showOrgUnitColumn={false}
            rowAction={(user) => {
              const name = employeeName(user);
              const reason =
                agent?.email.toLowerCase() === user.email.toLowerCase()
                  ? "You cannot delete your own account"
                  : accessGrants.some((grant) => grant.email === user.email.toLowerCase())
                    ? "Remove ACP access in User Management first"
                    : undefined;
              return (
                <div className="flex justify-end gap-1">
                  <IconButton label={"Edit " + name} onClick={() => setEditing(user)}>
                    <Pencil className="size-4" />
                  </IconButton>
                  <IconButton
                    label={"Delete " + name}
                    title={reason ?? "Delete " + name}
                    disabled={!!reason}
                    onClick={() => setRemoving(user)}
                    className="enabled:hover:text-brio-danger-ink"
                  >
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              );
            }}
            toolbarHeading={
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-base font-semibold">Directory</h1>
                  <p className="mt-1 text-sm text-brio-muted">
                    {users.length.toLocaleString()} users in {customer.name}
                  </p>
                </div>
                {id === WORKSPACE_ID && (
                  <Button
                    variant="primary"
                    icon={<Plus className="size-4" />}
                    onClick={() => setAdding(true)}
                  >
                    Onboard employee
                  </Button>
                )}
              </div>
            }
            emptyTitle="No users in this Workspace"
            emptyDescription="Directory users will appear here when the Workspace is available."
          />
        </>
      ) : tab === "delegates" && !users.length ? (
        <Card className="flex flex-1 flex-col justify-center">
          <EmptyState
            icon={<PlugZap className="size-5" />}
            title="Directory unavailable"
            description="Mailbox delegates can be managed once this customer's directory is available."
          />
        </Card>
      ) : tab === "signatures" ? (
        <SignaturesTab scope={ready} />
      ) : tab === "delegates" ? (
        <DelegatesTab scope={ready} />
      ) : tab === "vacation" ? (
        <VacationTab scope={ready} />
      ) : tab === "forwarding" ? (
        <ForwardingTab scope={ready} />
      ) : tab === "domains" ? (
        <Card className="flex flex-1 flex-col justify-center">
          <EmptyState
            icon={<PlugZap className="size-5" />}
            title={`${tab[0].toUpperCase()}${tab.slice(1)} integration needed`}
            description="This service needs a tenant-scoped backend and verified Google Workspace permissions before it can be managed here."
          />
        </Card>
      ) : tab === "email-recall" ? (
        <EmailRecallDirectory workspaceId={id} />
      ) : tab === "add-contact" ? (
        <AddContactTab scope={ready} />
      ) : (
        <HistoryTab key={logId ?? "history"} scope={ready} initialLogId={logId} />
      )}
    </div>
  );
}
