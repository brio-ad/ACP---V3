import { useState } from "react";
import { ChevronRight, ListChecks, Plus } from "lucide-react";
import { RecordsHeading, RecordsTable, RecordsViewport } from "../../components/RecordsTable";
import { DEFAULT_PAGE_SIZE, TablePagination, useTablePage } from "../../components/TablePagination";
import { Badge, Button, Card, EmptyState, Select, SearchInput } from "../../components/ui";
import {
  MODULE_LABEL,
  conditionSummary,
  targetName,
  type MembershipRule,
} from "../../groupsSpaces";
import { routeUrl, useStore } from "../../store";

type StatusFilter = "all" | "active" | "inactive";
function matches(rule: MembershipRule, term: string) {
  return (
    !term ||
    [
      rule.name,
      rule.description,
      conditionSummary(rule),
      ...rule.groupIds.map((id) => targetName("group", id)),
      ...rule.spaceIds.map((id) => targetName("space", id)),
    ]
      .join(" ")
      .toLowerCase()
      .includes(term)
  );
}

export function RuleStatus({ enabled }: { enabled: boolean }) {
  return (
    <Badge dot tone={enabled ? "green" : "slate"}>
      {enabled ? "Active" : "Inactive"}
    </Badge>
  );
}

export function GroupsRulesTab() {
  const { membershipRules, navigate } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const term = query.trim().toLowerCase();
  const filtered = membershipRules.filter(
    (rule) => (status === "all" || rule.enabled === (status === "active")) && matches(rule, term),
  );
  const { visibleRows, pagination, viewportRef, resetPage } = useTablePage(filtered);
  function clearFilters() {
    setQuery("");
    setStatus("all");
    resetPage();
  }
  return (
    <Card className="@container flex min-h-min min-w-0 flex-1 flex-col overflow-hidden">
      <div className="records-toolbar flex shrink-0 flex-col gap-4 @max-[32rem]:gap-3 @max-[32rem]:p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RecordsHeading
            title={MODULE_LABEL}
            description="Choose which groups and chat spaces new employees join."
          />
          <Button
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => navigate({ name: "groups-rule" })}
          >
            Create rule
          </Button>
        </div>
        {membershipRules.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput
              className="min-w-0 flex-auto basis-full @min-[36rem]:w-80 @min-[36rem]:flex-none"
              label="Search rules"
              placeholder="Search rules, groups or spaces"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPage();
              }}
            />
            <Select
              aria-label="Filter rules by status"
              className="w-auto min-w-32"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as StatusFilter);
                resetPage();
              }}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
            {(term || status !== "all") && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        )}
      </div>
      {filtered.length ? (
        <>
          <RecordsViewport ref={viewportRef} fill>
            <RecordsTable aria-label="Assignment Rules" className="table-fixed">
              <thead>
                <tr>
                  <th scope="col">Rule</th>
                  <th scope="col" className="hidden w-[32%] @min-[46rem]:table-cell">
                    Applies when
                  </th>
                  <th scope="col" className="hidden w-[22%] @min-[46rem]:table-cell">
                    Assignments
                  </th>
                  <th scope="col" className="hidden w-28 @min-[30rem]:table-cell">
                    Status
                  </th>
                  <th scope="col" className="w-16">
                    <span className="sr-only">Open rule</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((rule) => {
                  const route = { name: "groups-rule" as const, ruleId: rule.id };
                  const summary = conditionSummary(rule);
                  const groups = rule.groupIds.length,
                    spaces = rule.spaceIds.length;
                  const counts =
                    [
                      groups && groups + (groups === 1 ? " group" : " groups"),
                      spaces && spaces + (spaces === 1 ? " space" : " spaces"),
                    ]
                      .filter(Boolean)
                      .join(" · ") || "None";
                  return (
                    <tr
                      key={rule.id}
                      className="cursor-pointer focus-within:bg-brio-hover"
                      onClick={(e) => {
                        if (!(e.target as Element).closest("a")) navigate(route);
                      }}
                    >
                      <td>
                        <p className="truncate font-semibold" title={rule.name}>
                          {rule.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-brio-muted @min-[46rem]:hidden">
                          <span className="@min-[30rem]:hidden">
                            <RuleStatus enabled={rule.enabled} />
                          </span>
                          {counts}
                        </div>
                      </td>
                      <td className="hidden @min-[46rem]:table-cell">
                        <p
                          title={summary}
                          className="line-clamp-2 leading-5 text-brio-muted [overflow-wrap:anywhere]"
                        >
                          {summary}
                        </p>
                      </td>
                      <td className="hidden tabular-nums @min-[46rem]:table-cell">{counts}</td>
                      <td className="hidden @min-[30rem]:table-cell">
                        <RuleStatus enabled={rule.enabled} />
                      </td>
                      <td className="py-0">
                        <a
                          href={routeUrl(route)}
                          aria-label={"Edit " + rule.name}
                          className="flex size-11 items-center justify-center rounded-brio-control text-brio-muted hover:text-brio-ink focus-visible:outline-2 focus-visible:outline-brio-focus"
                          onClick={(e) => {
                            if (!e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                              e.preventDefault();
                              navigate(route);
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
          {(pagination.total > DEFAULT_PAGE_SIZE || pagination.pageSize !== DEFAULT_PAGE_SIZE) && (
            <TablePagination label="Rule pagination" noun="rule" {...pagination} />
          )}
        </>
      ) : (
        <EmptyState
          icon={<ListChecks className="size-5" />}
          title={membershipRules.length ? "No rules match your filters" : "No rules yet"}
          description={
            membershipRules.length
              ? "Try another search or clear your filters."
              : "Create a rule to assign groups and chat spaces during onboarding."
          }
        />
      )}
    </Card>
  );
}
