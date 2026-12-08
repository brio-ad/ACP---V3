import { formatDate } from "../data";
import { Badge, Card, CustomerStatusBadge } from "../components/ui";
import { useStore, type CustomerScope } from "../store";

export function WorkspaceOverview({ scope }: { scope: CustomerScope }) {
  const { connected } = useStore();
  const { customer, users, assignments, templates, delegations, logs } = scope;
  const activeUsers = users.filter((user) => user.status === "active");
  const suspended = users.length - activeUsers.length;
  const assigned = activeUsers.filter((user) => Boolean(assignments[user.id])).length;
  const coverage = activeUsers.length ? Math.round((assigned / activeUsers.length) * 100) : 0;
  const activeDelegates = delegations.filter((record) => record.status !== "pending").length;
  const pendingDelegates = delegations.length - activeDelegates;
  const recentActivity = [...logs]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 3);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-brio-title font-semibold">Overview</h1>
          <p className="mt-1 text-sm font-medium [overflow-wrap:anywhere]">{customer.name}</p>
          <p className="text-sm text-brio-muted [overflow-wrap:anywhere]">{customer.domain}</p>
        </div>
        {connected ? (
          <CustomerStatusBadge status={customer.status} />
        ) : (
          <Badge tone="slate">Demo preview</Badge>
        )}
      </div>

      {customer.status === "error" && (
        <p
          role="alert"
          className="rounded-brio-panel bg-brio-danger-bg px-4 py-3 text-sm text-brio-danger-ink"
        >
          The demo directory connection needs attention.
        </p>
      )}

      <div className="grid min-w-0 gap-4 @min-[52rem]:grid-cols-3">
        <Card className="min-w-0 p-5">
          <h2 className="text-sm font-medium text-brio-muted">Directory users</h2>
          <p className="mt-3 text-3xl font-semibold tabular-nums">
            {users.length.toLocaleString()}
          </p>
          <p className="mt-2 text-sm text-brio-muted tabular-nums">
            {activeUsers.length.toLocaleString()} active · {suspended.toLocaleString()} suspended
          </p>
        </Card>

        <Card className="min-w-0 p-5">
          <h2 className="text-sm font-medium text-brio-muted">Signature coverage</h2>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{coverage}%</p>
          <div
            role="progressbar"
            aria-label="Signature coverage for active users"
            aria-valuenow={coverage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-brio-subtle"
          >
            <div
              className="h-full rounded-full bg-brio-primary-active"
              style={{ width: `${coverage}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-brio-muted tabular-nums">
            {assigned.toLocaleString()} of {activeUsers.length.toLocaleString()} active users ·{" "}
            {templates.length.toLocaleString()} templates
          </p>
        </Card>

        <Card className="min-w-0 p-5">
          <h2 className="text-sm font-medium text-brio-muted">Mailbox delegates</h2>
          <p className="mt-3 text-3xl font-semibold tabular-nums">
            {activeDelegates.toLocaleString()}
          </p>
          <p className="mt-2 text-sm text-brio-muted tabular-nums">
            Active delegations{pendingDelegates > 0 ? ` · ${pendingDelegates} pending` : ""}
          </p>
        </Card>
      </div>

      <Card className="min-w-0 overflow-hidden">
        <div className="border-b border-brio-subtle px-5 py-4">
          <h2 className="text-base font-semibold">Recent activity</h2>
        </div>
        {recentActivity.length ? (
          <ul className="divide-y divide-brio-subtle">
            {recentActivity.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium [overflow-wrap:anywhere]">{log.name}</p>
                  <p className="text-xs text-brio-muted [overflow-wrap:anywhere]">{log.detail}</p>
                </div>
                <time dateTime={log.startedAt} className="shrink-0 text-xs text-brio-muted">
                  {formatDate(log.startedAt)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-sm text-brio-muted">No activity recorded yet.</p>
        )}
      </Card>
      {!connected && (
        <p className="text-xs text-brio-muted">
          Counts and activity reflect sample workspace data.
        </p>
      )}
    </div>
  );
}
