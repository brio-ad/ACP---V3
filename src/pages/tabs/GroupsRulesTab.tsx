import { RuleList } from "../GroupsRuleEditor";
import { useState } from "react";
import { ChevronRight, ListChecks, Plus } from "lucide-react";
import {
  RecordsHeading,
  RecordsPage,
  RecordsTable,
  RecordsToolbarControls,
  RecordsViewport,
} from "../../components/RecordsTable";
import { TablePagination, useTablePage } from "../../components/TablePagination";
import { Segmented, Button, EmptyState, ToolbarSearchInput } from "../../components/ui";
import { MODULE_LABEL, targetName } from "../../groupsSpaces";
import { useStore, routeUrl } from "../../store";
import { MembershipDetails } from "../MembershipDetails";

export function GroupsRulesTab() {
  const [view, setView] = useState<"departments" | "rules">("departments");
  const { route, membershipRules, teamTemplates, navigate } = useStore();
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const rules = membershipRules.filter((r) => r.departmentId);
  const forDepartment = (id: string) => rules.filter((r) => r.departmentId === id);
  const filtered = teamTemplates.filter((d) =>
    [
      d.name,
      ...(d.roles ?? []),
      ...d.groupIds.map((id) => targetName("group", id)),
      ...d.spaceIds.map((id) => targetName("space", id)),
      ...forDepartment(d.id).flatMap((r) => [
        ...r.groupIds.map((id) => targetName("group", id)),
        ...r.spaceIds.map((id) => targetName("space", id)),
      ]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
  const { visibleRows, pagination, viewportRef, resetPage } = useTablePage(filtered);
  if (route.name === "groups-rules" && route.entryId) {
    const department = teamTemplates.find((t) => t.id === route.entryId);
    return department ? (
      <MembershipDetails key={department.id} department={department} />
    ) : (
      <RecordsPage>
        <EmptyState
          icon={<ListChecks />}
          title="Department not found"
          description="This department may have been deleted."
        />
      </RecordsPage>
    );
  }
  const navigation = (
    <Segmented
      value={view}
      options={[
        { value: "departments", label: "Departments" },
        { value: "rules", label: "Rules" },
      ]}
      onChange={setView}
    />
  );
  return (
    <RecordsPage>
      {view === "rules" ? (
        <RuleList rules={rules} navigation={navigation} />
      ) : (
        <>
          <div className="records-toolbar flex shrink-0 flex-wrap items-center gap-3">
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <RecordsHeading
                title={MODULE_LABEL}
                description={
                  teamTemplates.length +
                  (teamTemplates.length === 1 ? " department" : " departments")
                }
              />
              <Button
                variant="primary"
                icon={<Plus aria-hidden className="size-4" />}
                onClick={() => navigate({ name: "department-editor" })}
              >
                Create department
              </Button>
            </div>
            <RecordsToolbarControls
              navigation={navigation}
              search={
                <ToolbarSearchInput
                  label="Search departments"
                  placeholder="Search by department, role or membership"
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
                <RecordsTable aria-label="Departments" className="table-fixed">
                  <thead>
                    <tr>
                      <th scope="col">Department</th>
                      <th scope="col" className="hidden w-[35%] @min-[40rem]:table-cell">
                        Roles
                      </th>
                      <th scope="col" className="hidden w-[20%] @min-[48rem]:table-cell">
                        Defaults
                      </th>
                      <th scope="col" className="hidden w-[12%] @min-[40rem]:table-cell">
                        Rules
                      </th>
                      <th scope="col" className="w-20">
                        <span className="sr-only">Details</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((d) => {
                      const destination = { name: "groups-rules", entryId: d.id } as const;
                      const roles = d.roles ?? [];
                      return (
                        <tr
                          key={d.id}
                          className="cursor-pointer focus-within:bg-brio-hover"
                          onClick={(e) => {
                            if (!(e.target as Element).closest("a")) navigate(destination);
                          }}
                        >
                          <td>
                            <p className="truncate font-semibold" title={d.name}>
                              {d.name}
                            </p>
                            <p className="mt-1 text-xs text-brio-muted @min-[40rem]:hidden">
                              {roles.length} roles · {d.groupIds.length + d.spaceIds.length}{" "}
                              defaults · {forDepartment(d.id).length} rules
                            </p>
                          </td>
                          <td className="hidden @min-[40rem]:table-cell">
                            <div title={roles.join(", ")} className="flex items-center gap-2">
                              <span className="truncate text-brio-muted">
                                {roles.slice(0, 2).join(", ") || "—"}
                              </span>
                              {roles.length > 2 && (
                                <span className="rounded-md bg-brio-hover px-2 py-1 text-xs">
                                  +{roles.length - 2}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="hidden @min-[48rem]:table-cell">
                            {d.groupIds.length} groups · {d.spaceIds.length} spaces
                          </td>
                          <td className="hidden @min-[40rem]:table-cell">
                            {forDepartment(d.id).length}
                          </td>
                          <td>
                            <a
                              href={routeUrl(destination)}
                              aria-label={"View department " + d.name}
                              className="ml-auto flex size-11 items-center justify-center rounded-brio-control text-brio-muted focus-visible:outline-2 focus-visible:outline-brio-focus"
                              onClick={(e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                  e.preventDefault();
                                  navigate(destination);
                                }
                              }}
                            >
                              <ChevronRight aria-hidden className="size-4" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </RecordsTable>
              </RecordsViewport>
              <TablePagination label="Department pagination" noun="department" {...pagination} />
            </>
          ) : (
            <EmptyState
              icon={<ListChecks />}
              title="No departments found"
              description="Try a different search or create a department."
            />
          )}
        </>
      )}
    </RecordsPage>
  );
}
