import { useState } from "react";
import { ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, EmptyState, Modal, Segmented, ToolbarSearchInput } from "../components/ui";
import {
  RecordsHeading,
  RecordsPage,
  RecordsTable,
  RecordsToolbarControls,
  RecordsViewport,
} from "../components/RecordsTable";
import { TablePagination, useTablePage } from "../components/TablePagination";
import { findTarget, type TeamTemplate } from "../groupsSpaces";
import { useStore } from "../store";
import { GroupsRuleEditor, RuleList } from "./GroupsRuleEditor";

const tabs = [
  { value: "roles", label: "Roles" },
  { value: "groups", label: "Groups" },
  { value: "spaces", label: "Chat spaces" },
  { value: "rules", label: "Role rules" },
] as const;
type DepartmentView = (typeof tabs)[number]["value"];

export function MembershipDetails({ department }: { department: TeamTemplate }) {
  const { membershipRules, navigate, deleteTeamTemplate, toast } = useStore();
  const [view, setView] = useState<DepartmentView>("roles");
  const [query, setQuery] = useState("");
  const [createRule, setCreateRule] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { roles = [], groupIds, spaceIds } = department;
  const rules = membershipRules.filter((rule) => rule.departmentId === department.id);
  const targetType = view === "groups" ? "group" : "space";
  const rows =
    view === "roles"
      ? roles.map((name) => ({ id: name, name, detail: "" }))
      : (view === "groups" ? groupIds : spaceIds).map((id) => {
          const target = findTarget(targetType, id);
          return { id, name: target?.name ?? id, detail: target?.detail ?? "" };
        });
  const term = query.trim().toLowerCase();
  const filtered = rows.filter((row) => (row.name + " " + row.detail).toLowerCase().includes(term));
  const { visibleRows, pagination, viewportRef, resetPage } = useTablePage(filtered);
  const noun = view === "roles" ? "role" : view === "groups" ? "group" : "chat space";
  const summary = [
    [roles.length, "role"],
    [groupIds.length, "group"],
    [spaceIds.length, "chat space"],
    [rules.length, "rule"],
  ]
    .map(([count, noun]) => count + " " + noun + (count === 1 ? "" : "s"))
    .join(" · ");
  const label = tabs.find((tab) => tab.value === view)?.label ?? "Roles";

  function changeView(next: DepartmentView) {
    setView(next);
    setQuery("");
    resetPage();
  }

  const heading = (
    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 break-words">
        <RecordsHeading title={department.name} description={summary} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<Pencil className="size-4" />}
          onClick={() => navigate({ name: "department-editor", departmentId: department.id })}
        >
          Edit department
        </Button>
        <Button
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => {
            changeView("rules");
            setCreateRule(true);
          }}
        >
          Create rule
        </Button>
        <Button
          variant="ghost"
          icon={<Trash2 className="size-4" />}
          onClick={() => setConfirm(true)}
        >
          Delete
        </Button>
      </div>
    </div>
  );
  const navigation = <Segmented options={[...tabs]} value={view} onChange={changeView} />;

  return (
    <RecordsPage>
      {view !== "rules" && (
        <div className="records-toolbar flex shrink-0 flex-wrap items-center gap-3">
          {heading}
          <RecordsToolbarControls
            navigation={navigation}
            search={
              <ToolbarSearchInput
                label={"Search " + label.toLowerCase()}
                placeholder={"Search " + label.toLowerCase()}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  resetPage();
                }}
              />
            }
          />
        </div>
      )}
      {view === "rules" ? (
        <RuleList
          departmentId={department.id}
          rules={rules}
          heading={heading}
          navigation={navigation}
        />
      ) : filtered.length ? (
        <>
          <RecordsViewport ref={viewportRef} fill>
            <RecordsTable aria-label={label} className="table-fixed">
              <thead>
                <tr>
                  <th scope="col">
                    {view === "roles" ? "Role" : view === "groups" ? "Group" : "Chat space"}
                  </th>
                  {view !== "roles" && (
                    <th scope="col" className="hidden w-[55%] @min-[40rem]:table-cell">
                      {view === "groups" ? "Email address" : "Description"}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.id}>
                    <td className="break-words">
                      <p className="font-semibold">{row.name}</p>
                      {row.detail && (
                        <p className="mt-1 text-xs text-brio-muted @min-[40rem]:hidden">
                          {row.detail}
                        </p>
                      )}
                    </td>
                    {view !== "roles" && (
                      <td className="hidden break-words text-brio-muted @min-[40rem]:table-cell">
                        {row.detail || "—"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </RecordsTable>
          </RecordsViewport>
          <TablePagination label={label + " pagination"} noun={noun} {...pagination} />
        </>
      ) : (
        <div className="flex flex-1 flex-col justify-center">
          <EmptyState
            icon={<ListChecks />}
            title={"No " + label.toLowerCase() + (term ? " found" : " configured")}
            description={
              term
                ? "Try a different search."
                : "Use Edit department to add " + label.toLowerCase() + "."
            }
          />
        </div>
      )}
      {createRule && (
        <GroupsRuleEditor departmentId={department.id} onClose={() => setCreateRule(false)} />
      )}
      {confirm && (
        <Modal
          open
          title="Delete department?"
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button onClick={() => setConfirm(false)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteTeamTemplate(department.id);
                  toast("Department deleted", "info");
                  navigate({ name: "groups-rules" });
                }}
              >
                Delete department
              </Button>
            </>
          }
        >
          Delete <strong>{department.name}</strong> and its membership rules? Existing employees
          keep their memberships.
        </Modal>
      )}
    </RecordsPage>
  );
}
