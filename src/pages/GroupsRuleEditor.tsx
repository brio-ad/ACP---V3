import { useState, type ReactNode } from "react";
import { ListChecks, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import {
  IconButton,
  Button,
  EmptyState,
  Field,
  Modal,
  Select,
  ToolbarSearchInput,
} from "../components/ui";
import {
  RecordsHeading,
  RecordsTable,
  RecordsToolbarControls,
  RecordsViewport,
} from "../components/RecordsTable";
import { TablePagination, useTablePage } from "../components/TablePagination";
import { MembershipChecklist } from "../components/MembershipChecklist";
import { departmentOf, onboardingRule, ruleRole, sameName } from "../departmentSetup";
import { MODULE_LABEL, targetName, type MembershipRule } from "../groupsSpaces";
import { useStore } from "../store";

export function GroupsRuleEditor({
  departmentId,
  rule,
  onClose,
}: {
  departmentId?: string;
  rule?: MembershipRule;
  onClose: () => void;
}) {
  const { teamTemplates, membershipRules, saveMembershipRule, toast } = useStore();
  const [id, setId] = useState(rule?.departmentId ?? departmentId ?? "");
  const [role, setRole] = useState(rule ? ruleRole(rule) : "");
  const [targets, setTargets] = useState({
    groupIds: rule?.groupIds ?? [],
    spaceIds: rule?.spaceIds ?? [],
  });
  const department = teamTemplates.find((d) => d.id === id);
  const duplicate =
    Boolean(role) &&
    membershipRules.find(
      (r) => r.departmentId === id && r.id !== rule?.id && sameName(ruleRole(r), role),
    );
  const count = targets.groupIds.length + targets.spaceIds.length;
  function save() {
    if (!department || !department.roles?.includes(role) || duplicate || !count) return;
    saveMembershipRule(
      onboardingRule(department, role, targets.groupIds, targets.spaceIds, rule?.id),
    );
    toast("Rule applied to future hires in " + department.name);
    onClose();
  }
  return (
    <Modal
      open
      title={rule ? "Edit rule" : "Create rule"}
      description="Add memberships for a specific role within a department."
      width="max-w-[76rem] [&_.brio-dialog-body]:@container"
      fillHeight
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-sm text-brio-muted" aria-live="polite">
            {!department || !role
              ? "Select a department and role."
              : count
                ? count + (count === 1 ? " membership selected" : " memberships selected")
                : "Select at least one group or chat space."}
          </span>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!department?.roles?.includes(role) || !!duplicate || !count}
            onClick={save}
          >
            Save &amp; Apply
          </Button>
        </>
      }
    >
      <fieldset className="mb-5 grid shrink-0 gap-4 rounded-brio-panel border border-brio-subtle bg-canvas px-4 pb-4 pt-2 @min-[42rem]:grid-cols-2">
        <legend className="px-2 text-sm font-semibold">When this rule applies</legend>
        <Field label="If department is" required>
          <Select
            data-dialog-autofocus
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setRole("");
            }}
          >
            <option value="">Select department</option>
            {teamTemplates.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="AND role is" required>
          <Select
            disabled={!department}
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="">{department ? "Select role" : "Select a department first"}</option>
            {department?.roles?.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </Field>
      </fieldset>
      {duplicate && (
        <p role="alert" className="mb-3 text-sm text-brio-danger-ink">
          A rule already exists for {duplicate.name}. Edit that rule to change its memberships.
        </p>
      )}
      <MembershipChecklist
        fillHeight
        selected={new Set([...targets.groupIds, ...targets.spaceIds])}
        description="Select the groups and chat spaces to add alongside the department’s defaults."
        onChange={(type, target, checked) => {
          const key = type === "group" ? "groupIds" : "spaceIds";
          setTargets((prev) => ({
            ...prev,
            [key]: checked ? [...prev[key], target] : prev[key].filter((t) => t !== target),
          }));
        }}
      />
    </Modal>
  );
}

export function RuleList({
  rules,
  departmentId,
  navigation,
  heading,
}: {
  rules: MembershipRule[];
  departmentId?: string;
  navigation?: ReactNode;
  heading?: ReactNode;
}) {
  const { teamTemplates, deleteMembershipRule, setMembershipRuleEnabled, navigate, toast } =
    useStore();
  const [editing, setEditing] = useState<MembershipRule | null | undefined>();
  const [deleting, setDeleting] = useState<MembershipRule>();
  const [query, setQuery] = useState("");
  const filtered = rules.filter((rule) =>
    [
      rule.name,
      ...rule.groupIds.map((id) => targetName("group", id)),
      ...rule.spaceIds.map((id) => targetName("space", id)),
    ].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const { visibleRows, pagination, viewportRef, resetPage } = useTablePage(filtered);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="records-toolbar flex shrink-0 flex-wrap items-center gap-3">
        {heading ??
          (!departmentId && (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <RecordsHeading
                title={MODULE_LABEL}
                description={rules.length + (rules.length === 1 ? " role rule" : " role rules")}
              />
              {teamTemplates.length ? (
                <Button
                  variant="primary"
                  icon={<Plus aria-hidden className="size-4" />}
                  onClick={() => setEditing(null)}
                >
                  Create rule
                </Button>
              ) : (
                <Button variant="primary" onClick={() => navigate({ name: "department-editor" })}>
                  Create department
                </Button>
              )}
            </div>
          ))}
        <RecordsToolbarControls
          navigation={navigation}
          search={
            <ToolbarSearchInput
              label="Search rules"
              placeholder={
                departmentId
                  ? "Search by role or membership"
                  : "Search by department, role or membership"
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPage();
              }}
            />
          }
        />
      </div>
      {filtered.length ? (
        <>
          <RecordsViewport ref={viewportRef} fill>
            <RecordsTable aria-label="Role rules" className="table-fixed">
              <thead>
                <tr>
                  <th scope="col">{departmentId ? "Role" : "Department and role"}</th>
                  <th scope="col" className="hidden w-[42%] @min-[42rem]:table-cell">
                    Memberships
                  </th>
                  <th scope="col" className="w-32 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <p className="break-words font-semibold">{ruleRole(rule)}</p>
                      <p className="mt-0.5 text-xs text-brio-muted">
                        {!departmentId && departmentOf(rule)}
                        {!rule.enabled && (departmentId ? "Paused" : " · Paused")}
                      </p>
                      <p className="mt-1 text-xs text-brio-muted @min-[42rem]:hidden">
                        {rule.groupIds.length} groups · {rule.spaceIds.length} spaces
                      </p>
                    </td>
                    <td className="hidden @min-[42rem]:table-cell">
                      {rule.groupIds.length > 0 && (
                        <p className="break-words">
                          <span className="text-brio-muted">Groups · </span>
                          {rule.groupIds.map((id) => targetName("group", id)).join(", ")}
                        </p>
                      )}
                      {rule.spaceIds.length > 0 && (
                        <p className="break-words">
                          <span className="text-brio-muted">Chat spaces · </span>
                          {rule.spaceIds.map((id) => targetName("space", id)).join(", ")}
                        </p>
                      )}
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <IconButton
                          label={"Edit rule for " + rule.name}
                          onClick={() => setEditing(rule)}
                        >
                          <Pencil className="size-4" />
                        </IconButton>
                        <IconButton
                          label={(rule.enabled ? "Pause" : "Resume") + " rule for " + rule.name}
                          onClick={() => {
                            setMembershipRuleEnabled(rule.id, !rule.enabled);
                            toast(rule.enabled ? "Rule paused" : "Rule resumed", "info");
                          }}
                        >
                          {rule.enabled ? (
                            <Pause className="size-4" />
                          ) : (
                            <Play className="size-4" />
                          )}
                        </IconButton>
                        <IconButton
                          label={"Delete rule for " + rule.name}
                          className="enabled:hover:text-brio-danger-ink"
                          onClick={() => setDeleting(rule)}
                        >
                          <Trash2 className="size-4" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </RecordsTable>
          </RecordsViewport>
          <TablePagination label="Role rule pagination" noun="rule" {...pagination} />
        </>
      ) : (
        <EmptyState
          icon={<ListChecks />}
          title={query ? "No rules found" : "No role rules"}
          description={
            query
              ? "Try a different search."
              : teamTemplates.length
                ? "Create a rule to add memberships for a specific role."
                : "Create a department and add its roles first."
          }
        />
      )}
      {editing !== undefined && (
        <GroupsRuleEditor
          departmentId={departmentId}
          rule={editing ?? undefined}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <Modal
          open
          title="Delete rule?"
          onClose={() => setDeleting(undefined)}
          footer={
            <>
              <Button onClick={() => setDeleting(undefined)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteMembershipRule(deleting.id);
                  setDeleting(undefined);
                }}
              >
                Delete rule
              </Button>
            </>
          }
        >
          Remove the rule for {deleting.name}? Existing employees keep their memberships.
        </Modal>
      )}
    </div>
  );
}
