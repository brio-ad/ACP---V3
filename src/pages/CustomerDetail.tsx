import { AlertTriangle, Plus, PlugZap } from "lucide-react";
import { useCustomer, useStore, WORKSPACE_ID, type CustomerTab } from "../store";
import { Button, Card, EmptyState } from "../components/ui";
import { SignaturesTab } from "./tabs/SignaturesTab";
import { DelegatesTab } from "./tabs/DelegatesTab";
import { HistoryTab } from "./tabs/HistoryTab";
import { EmailRecallDirectory } from "./EmailRecallDirectory";
import { EmailRecallUser } from "./EmailRecallUser";
import { AddContactTab } from "./tabs/AddContactTab";
import { UserTable } from "../components/UserTable";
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
  const { navigate } = useStore();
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
        <UserTable
          users={users}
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
                  onClick={() => navigate({ name: "add-employee" })}
                >
                  Add Employee
                </Button>
              )}
            </div>
          }
          emptyTitle="No users in this Workspace"
          emptyDescription="Directory users will appear here when the Workspace is available."
        />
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
