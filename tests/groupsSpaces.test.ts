import { expect, test } from "vitest";
import {
  GROUP_CATALOG,
  SPACE_CATALOG,
  buildOnboardingLog,
  conditionSummary,
  evaluateRules,
  seedMembershipRules,
  suggestWorkEmail,
  type EmployeeProfile,
  type MembershipRule,
} from "../src/groupsSpaces";

function profile(overrides: Partial<EmployeeProfile> = {}): EmployeeProfile {
  return {
    firstName: "Priya",
    lastName: "Sharma",
    email: "priya.sharma@brio.example",
    department: "Sales",
    title: "Account Executive",
    location: "Austin, TX",
    employmentType: "Full-time",
    startDate: "2026-01-05",
    ...overrides,
  };
}

function customRule(overrides: Partial<MembershipRule>): MembershipRule {
  return {
    id: "rule_custom",
    name: "Custom rule",
    description: "",
    enabled: true,
    match: "all",
    conditions: [
      { id: "c1", attribute: "department", operator: "is", value: "Sales" },
      { id: "c2", attribute: "title", operator: "contains", value: "Director" },
    ],
    groupIds: ["grp_sales_team"],
    spaceIds: ["spc_sales_general"],
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("demo catalog has sales groups and spaces with unique ids", () => {
  const groupNames = GROUP_CATALOG.map((group) => group.name);
  const spaceNames = SPACE_CATALOG.map((space) => space.name);
  expect(groupNames).toEqual(expect.arrayContaining(["Sales Team", "Sales Announcements"]));
  expect(spaceNames).toEqual(expect.arrayContaining(["Sales General", "Sales Collaboration"]));
  expect(new Set(GROUP_CATALOG.map((group) => group.id)).size).toBe(GROUP_CATALOG.length);
  expect(new Set(SPACE_CATALOG.map((space) => space.id)).size).toBe(SPACE_CATALOG.length);
});

test("seed rules return fresh copies", () => {
  const first = seedMembershipRules();
  first[0].conditions[0].value = "Changed";
  first[0].groupIds.push("grp_leadership");
  const second = seedMembershipRules();
  expect(second[0].conditions[0].value).toBe("Sales");
  expect(second[0].groupIds).toEqual(["grp_sales_team", "grp_sales_announcements"]);
  expect(second).toHaveLength(9);
});

test("Sales employees get the core sales groups and spaces from active rules only", () => {
  const rules = seedMembershipRules();
  const result = evaluateRules(profile(), rules);

  expect(result.matchedRules.map((rule) => rule.name)).toEqual(["Sales Department"]);
  expect(result.evaluatedRuleIds).toHaveLength(8);
  expect(result.pausedRuleIds).toEqual(["rule_design"]);
  expect(result.suggested.map((item) => `${item.type}:${item.name}`)).toEqual([
    "group:Sales Team",
    "group:Sales Announcements",
    "space:Sales General",
    "space:Sales Collaboration",
  ]);
  for (const suggested of result.suggested) {
    expect(suggested.ruleNames).toEqual(["Sales Department"]);
  }
});

test("combined conditions, locations and paused rules are evaluated correctly", () => {
  const rules = seedMembershipRules();
  const director = evaluateRules(
    profile({ title: "Sales Director", location: "New York, NY" }),
    rules,
  );
  expect(director.matchedRules.map((rule) => rule.name)).toEqual([
    "Sales Department",
    "Sales Leadership",
    "New York Office",
  ]);
  const names = director.suggested.map((item) => item.name);
  expect(names).toEqual(
    expect.arrayContaining(["Sales Leaders", "Sales Leadership", "New York Office"]),
  );

  const designer = evaluateRules(
    profile({
      department: "Design",
      title: "Senior Product Designer",
      location: "Remote",
    }),
    rules,
  );
  expect(designer.matchedRules).toEqual([]);
  expect(designer.suggested).toEqual([]);

  const contractor = evaluateRules(
    profile({
      department: "Support",
      title: "Customer Success Lead",
      location: "Chicago, IL",
      employmentType: "Contract",
    }),
    rules,
  );
  expect(contractor.matchedRules.map((rule) => rule.name)).toEqual(["Contractors"]);
  expect(contractor.suggested.map((item) => item.name)).toEqual([
    "External Collaborators",
    "Contractor Lounge",
  ]);
});

test("suggestions are de-duplicated and keep every matching rule as a source", () => {
  const rules = [
    customRule({ id: "rule_one", name: "Sales team" }),
    customRule({
      id: "rule_two",
      name: "Sales directors",
      conditions: [{ id: "c1", attribute: "title", operator: "contains", value: "director" }],
    }),
    customRule({
      id: "rule_paused",
      name: "Paused sales",
      enabled: false,
    }),
  ];
  const result = evaluateRules(profile({ title: "Sales Director" }), rules);
  expect(result.matchedRules.map((rule) => rule.name)).toEqual(["Sales team", "Sales directors"]);
  expect(result.suggested).toHaveLength(2);
  const group = result.suggested.find((item) => item.type === "group");
  expect(group?.ruleIds).toEqual(["rule_one", "rule_two"]);
  expect(group?.ruleNames).toEqual(["Sales team", "Sales directors"]);
});

test("negated, any-match, case-insensitive and blank conditions are handled", () => {
  const base = profile({ department: "Engineering", title: "Software Engineer" });
  const isNot = customRule({
    id: "rule_not",
    conditions: [{ id: "c1", attribute: "department", operator: "is-not", value: "sales" }],
    groupIds: ["grp_engineering"],
    spaceIds: [],
  });
  expect(evaluateRules(base, [isNot]).matchedRules).toHaveLength(1);

  const any = customRule({
    id: "rule_any",
    match: "any",
    conditions: [
      { id: "c1", attribute: "department", operator: "is", value: "Sales" },
      { id: "c2", attribute: "title", operator: "contains", value: "ENGINEER" },
    ],
  });
  expect(evaluateRules(base, [any]).matchedRules).toHaveLength(1);

  const blank = customRule({
    id: "rule_blank",
    conditions: [{ id: "c1", attribute: "department", operator: "is", value: "   " }],
  });
  expect(evaluateRules(base, [blank]).matchedRules).toHaveLength(0);

  const noConditions = customRule({ id: "rule_empty", conditions: [] });
  expect(evaluateRules(base, [noConditions]).matchedRules).toHaveLength(0);
});

test("onboarding log captures employee, matched rules and per-assignment results", () => {
  const log = buildOnboardingLog({
    customerId: "c_brio",
    profile: profile(),
    matchedRuleNames: ["Sales Department"],
    outcomes: evaluateRules(profile(), seedMembershipRules()).suggested,
    startedAt: "2026-01-02T10:00:00.000Z",
    durationMs: 480,
    triggeredBy: "admin@brio.example",
  });
  expect(log.customerId).toBe("c_brio");
  expect(log.kind).toBe("onboarding");
  expect(log.action).toBe("onboarding-completed");
  expect(log.name).toBe("Priya Sharma");
  expect(log.detail).toBe("Account Executive · Sales");
  expect(log.triggeredBy).toBe("admin@brio.example");
  expect(log.onboarding).toMatchObject({
    employeeId: "new-hire:priya.sharma@brio.example",
    employeeName: "Priya Sharma",
    employeeEmail: "priya.sharma@brio.example",
    employeeTitle: "Account Executive",
    employeeDepartment: "Sales",
    employeeLocation: "Austin, TX",
    employeeEmploymentType: "Full-time",
    matchedRuleNames: ["Sales Department"],
  });
  expect(log.results).toHaveLength(4);
  expect(log.results.map((result) => result.status)).toEqual(Array(4).fill("applied"));
  expect(log.results.map((result) => result.targetType)).toEqual([
    "group",
    "group",
    "space",
    "space",
  ]);
  expect(log.results[0].email).toBe("sales-team@brio.example");
  expect(log.results[2].name).toBe("Sales General");
});

test("helpers summarise conditions and suggest work emails", () => {
  const rule = customRule({});
  expect(conditionSummary(rule)).toBe("Department is Sales and Role contains Director");
  expect(conditionSummary({ conditions: [], match: "all" })).toBe("No conditions");
  expect(suggestWorkEmail(" Priya ", "Sharma", "brio.example")).toBe("priya.sharma@brio.example");
  expect(suggestWorkEmail("", "", "brio.example")).toBe("");
});

test("team and role tags require the team and one complete role", () => {
  const rule = customRule({
    match: "all",
    conditions: [
      { id: "a", attribute: "team", operator: "is", value: "XYZ" },
      {
        id: "b",
        attribute: "title",
        operator: "one-of",
        value:
          "Sr. Developer, Developer / Front-end Developer, Backend Developer, Engineer, Architect",
      },
    ],
  });
  const matches = (title: string, team?: string) =>
    evaluateRules(profile({ team, title }), [rule]).matchedRules.length;
  for (const title of [
    "Sr.Developer",
    "Senior Developer",
    "Front - end developer",
    "back-end developer",
    "Engineer",
    "architect",
  ])
    expect(matches(title, " xyz ")).toBe(1);
  expect(matches("Developer", "ABC")).toBe(0);
  expect(matches("Developer")).toBe(0);
  expect(matches("Engineering Manager", "XYZ")).toBe(0);
});

test("tags match complete tokens and empty fields never trigger exclusions", () => {
  const rule = customRule({
    conditions: [{ id: "t", attribute: "tags", operator: "one-of", value: "Platform, Mobile" }],
  });
  expect(evaluateRules(profile({ tags: "QA, MOBILE" }), [rule]).matchedRules).toHaveLength(1);
  expect(evaluateRules(profile({ tags: "MobileApps" }), [rule]).matchedRules).toHaveLength(0);
  expect(
    evaluateRules(profile({ department: "" }), [
      customRule({
        conditions: [{ id: "a", attribute: "department", operator: "is-not", value: "Sales" }],
      }),
    ]).matchedRules,
  ).toHaveLength(0);
});

import { provisionEmployee } from "../server/gamOnboarding";
function workspace(run: (args: string[]) => Promise<void>) {
  const rule = customRule({
    conditions: [{ id: "t", attribute: "tags", operator: "one-of", value: "Web" }],
    groupIds: ["g"],
    spaceIds: ["s"],
  });
  return {
    domain: "brio.example",
    admin: "admin@brio.example",
    rules: [rule, { ...rule, id: "second" }],
    groupEmails: new Map([["g", "web@brio.example"]]),
    spaceNames: new Map([["s", "spaces/abc"]]),
    run,
  };
}
test("GAM creates first, deduplicates targets and reports partial confirmation", async () => {
  const calls: string[][] = [];
  const result = await provisionEmployee(
    profile({ tags: "web" }),
    workspace(async (args) => {
      calls.push(args);
      if (args[0] === "update") throw Error();
    }),
  );
  expect(calls[0].slice(0, 3)).toEqual(["create", "user", profile().email]);
  expect(calls[1]).toEqual([
    "update",
    "group",
    "web@brio.example",
    "add",
    "member",
    profile().email,
  ]);
  expect(calls[2]).toEqual([
    "user",
    "admin@brio.example",
    "create",
    "chatmember",
    "asadmin",
    "spaces/abc",
    "user",
    profile().email,
  ]);
  expect(result.memberships.map((item) => item.confirmed)).toEqual([false, true]);
});
test("GAM fails closed for unknown targets, external accounts and failed creation", async () => {
  const calls: string[][] = [];
  const ws = workspace(async (args) => {
    calls.push(args);
    throw Error("duplicate");
  });
  await expect(
    provisionEmployee(profile({ tags: "web", email: "x@other.example" }), ws),
  ).rejects.toThrow("Invalid");
  await expect(
    provisionEmployee(profile({ tags: "web" }), { ...ws, spaceNames: new Map() }),
  ).rejects.toThrow("Unverified");
  expect(calls).toHaveLength(0);
  await expect(provisionEmployee(profile({ tags: "web" }), ws)).rejects.toThrow("duplicate");
  expect(calls).toHaveLength(1);
});

test("GAM uses approved template changes before creating memberships", async () => {
  const calls: string[][] = [];
  const ws = workspace(async (args) => {
    calls.push(args);
  });
  ws.groupEmails.set("extra", "extra@brio.example");
  const selectedTemplate = {
    id: "sales",
    name: "Sales",
    tags: [],
    groupIds: ["g"],
    spaceIds: ["s"],
  };
  const result = await provisionEmployee(profile({ team: "Sales", title: "" }), {
    ...ws,
    selectedTemplate,
    approvedChanges: [
      { type: "group", id: "g", include: false },
      { type: "group", id: "extra", include: true },
    ],
  });
  expect(result.memberships.map((item) => item.id)).toEqual(["extra", "s"]);
  expect(calls[1][2]).toBe("extra@brio.example");
});

test("a limited role keeps explicit role matches and deduplicated requirements", () => {
  const rules = seedMembershipRules();
  const intern = customRule({
    name: "Sales interns",
    conditions: [
      { id: "dept", attribute: "department", operator: "is", value: "Sales" },
      { id: "intern", attribute: "title", operator: "is", value: "Intern" },
    ],
    groupIds: ["grp_all_company", "grp_sales_announcements"],
    spaceIds: [],
  });
  const match = evaluateRules(profile({ title: "Intern" }), [...rules, intern], undefined, {
    groupIds: ["grp_all_company"],
    spaceIds: ["spc_welcome_lounge"],
    limitedRoles: ["Intern"],
  });
  expect(match.suggested.map((item) => item.id)).toEqual([
    "grp_all_company",
    "spc_welcome_lounge",
    "grp_sales_announcements",
  ]);
});
test("GAM keeps required groups when an override tries to remove them", async () => {
  const ws = workspace(async () => {});
  const result = await provisionEmployee(profile({ title: "Intern", tags: "web" }), {
    ...ws,
    defaults: { limitedRoles: ["Intern"], groupIds: ["g"], spaceIds: [] },
    approvedChanges: [{ type: "group", id: "g", include: false }],
  });
  expect(result.memberships).toEqual([{ id: "g", type: "group", confirmed: true }]);
});
