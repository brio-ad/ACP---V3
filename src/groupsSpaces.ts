import type { LogEntry, LogResult, OnboardingLogMeta } from "./data";

/**
 * Shared display name for navigation and headings.
 * Route slugs stay stable (`#/groups-and-spaces...`).
 */
export const MODULE_LABEL = "Onboarding Rules";

export type MembershipAttribute =
  | "tags"
  | "team"
  | "department"
  | "title"
  | "location"
  | "employmentType";
export type ConditionOperator = "one-of" | "is" | "is-not" | "contains";
export type MatchMode = "all" | "any";
export type TargetType = "group" | "space";
export interface RuleCondition {
  id: string;
  attribute: MembershipAttribute;
  operator: ConditionOperator;
  value: string;
}

export interface MembershipRule {
  departmentId?: string;
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  match: MatchMode;
  conditions: RuleCondition[];
  groupIds: string[];
  spaceIds: string[];
  updatedAt: string;
}

export interface MembershipDefaults {
  groupIds: string[];
  spaceIds: string[];
  limitedRoles: string[];
}
export function seedMembershipDefaults(): MembershipDefaults {
  return { groupIds: ["grp_all_company"], spaceIds: [], limitedRoles: ["Intern"] };
}

export interface TeamTemplate {
  roles?: string[];
  id: string;
  name: string;
  tags: string[];
  groupIds: string[];
  spaceIds: string[];
}

export function seedTeamTemplates(): TeamTemplate[] {
  return [
    {
      id: "team_sales",
      name: "Sales",
      tags: ["Sales", "Business development"],
      groupIds: ["grp_sales_team", "grp_sales_announcements"],
      spaceIds: ["spc_sales_general", "spc_sales_collaboration"],
    },
    {
      id: "team_marketing",
      name: "Marketing",
      tags: ["Marketing", "Campaigns"],
      groupIds: ["grp_marketing"],
      spaceIds: ["spc_marketing_campaigns"],
    },
    {
      id: "team_dev",
      name: "Development",
      tags: ["Development", "Engineering"],
      groupIds: ["grp_engineering"],
      spaceIds: ["spc_engineering_hub", "spc_engineering_releases"],
    },
    {
      id: "team_support",
      name: "Support",
      tags: ["Support", "Customer success"],
      groupIds: ["grp_customer_success"],
      spaceIds: ["spc_customer_success"],
    },
    {
      id: "team_it",
      name: "IT / Admin",
      tags: ["IT", "Admin"],
      groupIds: ["grp_it"],
      spaceIds: ["spc_it"],
    },
    {
      id: "team_management",
      name: "Management",
      tags: ["Management", "Leadership"],
      groupIds: ["grp_leadership"],
      spaceIds: ["spc_leadership_room"],
    },
  ];
}

export interface AssignmentTarget {
  id: string;
  name: string;
  /** Group email address or short space description. */
  detail: string;
  members: number;
}

export interface EmployeeProfile {
  team?: string;
  tags?: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  title: string;
  location: string;
  employmentType: string;
}

export interface AttributeDefinition {
  key: MembershipAttribute;
  label: string;
  values: string[];
  placeholder: string;
}

export interface SuggestedTarget {
  type: TargetType;
  id: string;
  name: string;
  detail: string;
  ruleIds: string[];
  ruleNames: string[];
}

export interface RuleEvaluation {
  /** Enabled rules that matched the profile, in rule order. */
  matchedRules: MembershipRule[];
  /** De-duplicated suggested targets across matched rules. */
  suggested: SuggestedTarget[];
  evaluatedRuleIds: string[];
  pausedRuleIds: string[];
}

export const DEPARTMENTS = [
  "Facility Management",
  "Design",
  "Engineering",
  "Marketing",
  "Operations",
  "Sales",
  "Support",
];
export const LOCATIONS = ["New York, NY", "Chicago, IL", "Austin, TX", "Seattle, WA", "Remote"];
export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Intern"];
export const JOB_TITLE_SUGGESTIONS = [
  "Intern",
  "Security",
  "Account Executive",
  "Sales Director",
  "Software Engineer",
  "Engineering Manager",
  "DevOps Engineer",
  "Senior Product Designer",
  "Growth Marketer",
  "Content Strategist",
  "HR Business Partner",
  "Finance Analyst",
  "Customer Success Lead",
];

export const ATTRIBUTES: AttributeDefinition[] = [
  { key: "tags", label: "Tags", placeholder: "e.g. platform, mobile", values: [] },
  { key: "team", label: "Team", values: ["XYZ"], placeholder: "e.g. XYZ" },
  {
    key: "department",
    label: "Department",
    values: DEPARTMENTS,
    placeholder: "Select or type a department",
  },
  {
    key: "title",
    label: "Role",
    values: JOB_TITLE_SUGGESTIONS,
    placeholder: "e.g. Account Executive",
  },
  {
    key: "location",
    label: "Location",
    values: LOCATIONS,
    placeholder: "Select or type a location",
  },
  {
    key: "employmentType",
    label: "Employment type",
    values: EMPLOYMENT_TYPES,
    placeholder: "Select or type an employment type",
  },
];

export const OPERATORS: { value: ConditionOperator; label: string }[] = [
  { value: "one-of", label: "is one of" },
  { value: "is", label: "is" },
  { value: "is-not", label: "is not" },
  { value: "contains", label: "contains" },
];

export const GROUP_CATALOG: AssignmentTarget[] = [
  {
    id: "grp_facility_security",
    name: "Facility Security",
    detail: "facility-security@brio.example",
    members: 12,
  },
  { id: "grp_it", name: "IT Administration", detail: "it-admin@brio.example", members: 6 },
  {
    id: "grp_all_company",
    name: "All Company",
    detail: "all-company@brio.example",
    members: 48,
  },
  {
    id: "grp_leadership",
    name: "Leadership Team",
    detail: "leadership-team@brio.example",
    members: 5,
  },
  {
    id: "grp_sales_team",
    name: "Sales Team",
    detail: "sales-team@brio.example",
    members: 8,
  },
  {
    id: "grp_sales_announcements",
    name: "Sales Announcements",
    detail: "sales-announcements@brio.example",
    members: 24,
  },
  {
    id: "grp_sales_leaders",
    name: "Sales Leaders",
    detail: "sales-leaders@brio.example",
    members: 3,
  },
  {
    id: "grp_engineering",
    name: "Engineering",
    detail: "engineering@brio.example",
    members: 16,
  },
  {
    id: "grp_engineering_leads",
    name: "Engineering Leads",
    detail: "engineering-leads@brio.example",
    members: 4,
  },
  {
    id: "grp_marketing",
    name: "Marketing",
    detail: "marketing@brio.example",
    members: 7,
  },
  {
    id: "grp_product_design",
    name: "Product & Design",
    detail: "product-design@brio.example",
    members: 9,
  },
  {
    id: "grp_people_ops",
    name: "People Operations",
    detail: "people-ops@brio.example",
    members: 5,
  },
  {
    id: "grp_finance",
    name: "Finance",
    detail: "finance@brio.example",
    members: 4,
  },
  {
    id: "grp_customer_success",
    name: "Customer Success",
    detail: "customer-success@brio.example",
    members: 6,
  },
  {
    id: "grp_external_collaborators",
    name: "External Collaborators",
    detail: "external-collaborators@brio.example",
    members: 5,
  },
  {
    id: "grp_new_york_office",
    name: "New York Office",
    detail: "new-york-office@brio.example",
    members: 18,
  },
  {
    id: "grp_austin_office",
    name: "Austin Office",
    detail: "austin-office@brio.example",
    members: 7,
  },
];

export const SPACE_CATALOG: AssignmentTarget[] = [
  {
    id: "spc_security_operations",
    name: "Security Operations",
    detail: "Shift handovers and facility updates.",
    members: 12,
  },
  {
    id: "spc_it",
    name: "IT Operations",
    detail: "Systems and Workspace administration.",
    members: 6,
  },
  {
    id: "spc_welcome_lounge",
    name: "Welcome Lounge",
    detail: "A place for new hires to meet the team and ask questions.",
    members: 48,
  },
  {
    id: "spc_watercooler",
    name: "Watercooler",
    detail: "Non-work chat, photos, and community clubs.",
    members: 41,
  },
  {
    id: "spc_sales_general",
    name: "Sales General",
    detail: "Day-to-day conversation for the sales team.",
    members: 9,
  },
  {
    id: "spc_sales_collaboration",
    name: "Sales Collaboration",
    detail: "Deal reviews, shared playbooks, and cross-team asks.",
    members: 12,
  },
  {
    id: "spc_sales_leadership",
    name: "Sales Leadership",
    detail: "Pipeline planning and coaching for sales directors.",
    members: 4,
  },
  {
    id: "spc_engineering_hub",
    name: "Engineering Hub",
    detail: "Engineering updates, questions, and demos.",
    members: 16,
  },
  {
    id: "spc_engineering_releases",
    name: "Engineering Releases",
    detail: "Release notes, incidents, and deployment coordination.",
    members: 14,
  },
  {
    id: "spc_engineering_leadership",
    name: "Engineering Leadership",
    detail: "Staff planning and people updates for engineering managers.",
    members: 4,
  },
  {
    id: "spc_marketing_campaigns",
    name: "Marketing Campaigns",
    detail: "Campaign planning, launches, and performance.",
    members: 7,
  },
  {
    id: "spc_design_critique",
    name: "Design Critique",
    detail: "Work-in-progress reviews and design feedback.",
    members: 9,
  },
  {
    id: "spc_people_ops",
    name: "People Ops",
    detail: "Hiring, benefits, and workplace updates.",
    members: 5,
  },
  {
    id: "spc_customer_success",
    name: "Customer Success",
    detail: "Customer escalations, renewals, and playbooks.",
    members: 6,
  },
  {
    id: "spc_contractor_lounge",
    name: "Contractor Lounge",
    detail: "Resources and updates for external collaborators.",
    members: 5,
  },
  {
    id: "spc_new_york_office",
    name: "New York Office",
    detail: "Coordination for the New York headquarters.",
    members: 18,
  },
  {
    id: "spc_austin_office",
    name: "Austin Office",
    detail: "Coordination for the Austin office.",
    members: 7,
  },
  {
    id: "spc_leadership_room",
    name: "Leadership Room",
    detail: "Planning and decisions for company leadership.",
    members: 5,
  },
];

export function ruleUid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function ago(days: number, hour = 10, minute = 20) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

/** Fresh copies of the seeded membership rules. */
export function seedMembershipRules(): MembershipRule[] {
  return [
    {
      id: "rule_sales",
      name: "Sales Department",
      description: "Core sales groups and spaces for every new sales hire.",
      enabled: true,
      match: "all",
      conditions: [
        { id: "cond_sales_dept", attribute: "department", operator: "is", value: "Sales" },
      ],
      groupIds: ["grp_sales_team", "grp_sales_announcements"],
      spaceIds: ["spc_sales_general", "spc_sales_collaboration"],
      updatedAt: ago(12),
    },
    {
      id: "rule_sales_leadership",
      name: "Sales Leadership",
      description: "Extra access for sales directors.",
      enabled: true,
      match: "all",
      conditions: [
        { id: "cond_sales_lead_dept", attribute: "department", operator: "is", value: "Sales" },
        {
          id: "cond_sales_lead_title",
          attribute: "title",
          operator: "contains",
          value: "Director",
        },
      ],
      groupIds: ["grp_sales_leaders"],
      spaceIds: ["spc_sales_leadership"],
      updatedAt: ago(11),
    },
    {
      id: "rule_engineering",
      name: "Engineering",
      description: "Engineering-wide groups and spaces for new engineers.",
      enabled: true,
      match: "all",
      conditions: [
        {
          id: "cond_engineering_dept",
          attribute: "department",
          operator: "is",
          value: "Engineering",
        },
      ],
      groupIds: ["grp_engineering"],
      spaceIds: ["spc_engineering_hub", "spc_engineering_releases"],
      updatedAt: ago(10),
    },
    {
      id: "rule_engineering_managers",
      name: "Engineering Managers",
      description: "Planning spaces for engineering managers and leads.",
      enabled: true,
      match: "all",
      conditions: [
        {
          id: "cond_eng_mgr_dept",
          attribute: "department",
          operator: "is",
          value: "Engineering",
        },
        { id: "cond_eng_mgr_title", attribute: "title", operator: "contains", value: "Manager" },
      ],
      groupIds: ["grp_engineering_leads"],
      spaceIds: ["spc_engineering_leadership"],
      updatedAt: ago(9),
    },
    {
      id: "rule_marketing",
      name: "Marketing",
      description: "Marketing team group and campaign space.",
      enabled: true,
      match: "all",
      conditions: [
        { id: "cond_marketing_dept", attribute: "department", operator: "is", value: "Marketing" },
      ],
      groupIds: ["grp_marketing"],
      spaceIds: ["spc_marketing_campaigns"],
      updatedAt: ago(8),
    },
    {
      id: "rule_new_york",
      name: "New York Office",
      description: "Office groups and spaces for employees based in New York.",
      enabled: true,
      match: "all",
      conditions: [
        { id: "cond_ny_location", attribute: "location", operator: "is", value: "New York, NY" },
      ],
      groupIds: ["grp_new_york_office"],
      spaceIds: ["spc_new_york_office"],
      updatedAt: ago(7),
    },
    {
      id: "rule_contractors",
      name: "Contractors",
      description: "Access and updates for contract and temporary staff.",
      enabled: true,
      match: "all",
      conditions: [
        {
          id: "cond_contractors_type",
          attribute: "employmentType",
          operator: "is",
          value: "Contract",
        },
      ],
      groupIds: ["grp_external_collaborators"],
      spaceIds: ["spc_contractor_lounge"],
      updatedAt: ago(6),
    },
    {
      id: "rule_design",
      name: "Design Team",
      description:
        "Product design group and critique space. Paused while the team structure is reviewed.",
      enabled: false,
      match: "all",
      conditions: [
        { id: "cond_design_dept", attribute: "department", operator: "is", value: "Design" },
      ],
      groupIds: ["grp_product_design"],
      spaceIds: ["spc_design_critique"],
      updatedAt: ago(5),
    },
    {
      id: "rule_facility_security",
      name: "Facility Management · Security",
      description: "Security staff in Facility Management.",
      enabled: true,
      match: "all",
      conditions: [
        {
          id: "facility_department",
          attribute: "department",
          operator: "is",
          value: "Facility Management",
        },
        { id: "facility_role", attribute: "title", operator: "is", value: "Security" },
      ],
      groupIds: ["grp_facility_security"],
      spaceIds: ["spc_security_operations"],
      updatedAt: ago(4),
    },
  ];
}

export function attributeDefinition(attribute: MembershipAttribute): AttributeDefinition {
  return ATTRIBUTES.find((entry) => entry.key === attribute) ?? ATTRIBUTES[0];
}

export function attributeLabel(attribute: MembershipAttribute) {
  return attributeDefinition(attribute).label;
}

export function operatorLabel(operator: ConditionOperator) {
  return OPERATORS.find((entry) => entry.value === operator)?.label ?? operator;
}

export function describeCondition(condition: RuleCondition) {
  const value = condition.value.trim() || "…";
  return `${attributeLabel(condition.attribute)} ${operatorLabel(condition.operator)} ${value}`;
}

export function findTarget(type: TargetType, id: string): AssignmentTarget | undefined {
  return (type === "group" ? GROUP_CATALOG : SPACE_CATALOG).find((entry) => entry.id === id);
}

export function targetName(type: TargetType, id: string) {
  return findTarget(type, id)?.name ?? "Unknown target";
}

export function conditionSummary(rule: Pick<MembershipRule, "match" | "conditions">) {
  if (!rule.conditions.length) return "No conditions";
  const joiner = rule.match === "all" ? "and" : "or";
  return rule.conditions.map(describeCondition).join(` ${joiner} `);
}

export function roleTags(value: string) {
  return [
    ...new Set(
      value
        .split(/[,;\n/]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}
function roleKey(value: string) {
  return normalize(value)
    .replace(/^sr\.?(?=\s|[a-z])/, "senior ")
    .replace(/^(front|back)[\s-]*end\b/, "$1end")
    .replace(/\s+/g, " ")
    .trim();
}
const normalize = (value: string) => value.trim().toLowerCase();

export function conditionMatches(condition: RuleCondition, profile: EmployeeProfile) {
  const expected = normalize(condition.value);
  if (!expected) return false;
  const actual = normalize(profile[condition.attribute] ?? "");
  if (!actual) return false;
  if (condition.attribute === "tags") {
    const assigned = roleTags(actual);
    const matches = roleTags(expected).some((tag) => assigned.includes(tag));
    return condition.operator === "is-not" ? !matches : matches;
  }
  if (condition.operator === "one-of")
    return (
      condition.attribute === "title" &&
      roleTags(expected).some((tag) => roleKey(tag) === roleKey(actual))
    );

  if (condition.operator === "is") return actual === expected;
  if (condition.operator === "is-not") return actual !== expected;
  return actual.includes(expected);
}

export function ruleMatchesProfile(
  rule: Pick<MembershipRule, "match" | "conditions">,
  profile: EmployeeProfile,
) {
  if (!rule.conditions.length) return false;
  if (rule.conditions.some((condition) => !condition.value.trim())) return false;
  return rule.match === "all"
    ? rule.conditions.every((condition) => conditionMatches(condition, profile))
    : rule.conditions.some((condition) => conditionMatches(condition, profile));
}

export function limitedRole(title: string, roles: string[]) {
  const actual = roleKey(title);
  return roles.find((role) => {
    const key = roleKey(role);
    return (
      key &&
      ((" " + actual.replace(/[-/]+/g, " ") + " ").includes(" " + key + " ") || actual === key)
    );
  });
}

// Apply the same department and role restrictions in the preview and the server adapter.
export function membershipSources(
  profile: EmployeeProfile,
  rules: MembershipRule[],
  template?: TeamTemplate,
  defaults?: MembershipDefaults,
) {
  const limited = limitedRole(profile.title, defaults?.limitedRoles ?? []);
  const matchedRules = rules.filter(
    (rule) =>
      rule.enabled &&
      ruleMatchesProfile(rule, profile) &&
      (!limited ||
        rule.conditions.some(
          (condition) =>
            condition.attribute === "title" &&
            condition.operator !== "is-not" &&
            conditionMatches(condition, profile) &&
            roleTags(condition.value).some(
              (value) =>
                roleKey(value) === roleKey(limited) || roleKey(value) === roleKey(profile.title),
            ),
        )),
  );
  const sources: Pick<MembershipRule, "id" | "name" | "groupIds" | "spaceIds">[] = [];
  if (defaults) sources.push({ id: "required", name: "Everyone", ...defaults });
  if (template && !limited) sources.push(template);
  sources.push(...matchedRules);
  return { matchedRules, sources, limited };
}

export function evaluateRules(
  profile: EmployeeProfile,
  rules: MembershipRule[],
  template?: TeamTemplate,
  defaults?: MembershipDefaults,
): RuleEvaluation {
  const active = rules.filter((rule) => rule.enabled);
  const paused = rules.filter((rule) => !rule.enabled);
  const { matchedRules, sources } = membershipSources(profile, rules, template, defaults);
  const suggested: SuggestedTarget[] = [];
  const byKey = new Map<string, SuggestedTarget>();
  for (const rule of sources) {
    const lists: [TargetType, string[]][] = [
      ["group", rule.groupIds],
      ["space", rule.spaceIds],
    ];
    for (const [type, ids] of lists) {
      for (const id of ids) {
        const target = findTarget(type, id);
        if (!target) continue;
        const key = `${type}:${id}`;
        let entry = byKey.get(key);
        if (!entry) {
          entry = {
            type,
            id,
            name: target.name,
            detail: target.detail,
            ruleIds: [],
            ruleNames: [],
          };
          byKey.set(key, entry);
          suggested.push(entry);
        }
        if (!entry.ruleIds.includes(rule.id)) {
          entry.ruleIds.push(rule.id);
          if (!entry.ruleNames.includes(rule.name)) entry.ruleNames.push(rule.name);
        }
      }
    }
  }
  return {
    matchedRules,
    suggested,
    evaluatedRuleIds: active.map((rule) => rule.id),
    pausedRuleIds: paused.map((rule) => rule.id),
  };
}

export function suggestWorkEmail(firstName: string, lastName: string, domain: string) {
  const clean = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  const first = clean(firstName);
  const last = clean(lastName);
  if (!first && !last) return "";
  return `${[first, last].filter(Boolean).join(".")}@${domain}`;
}

export function employeeFullName(profile: Pick<EmployeeProfile, "firstName" | "lastName">) {
  return `${profile.firstName.trim()} ${profile.lastName.trim()}`.trim();
}

export function onboardingEmployeeId(profile: Pick<EmployeeProfile, "email">) {
  return `new-hire:${profile.email.trim().toLowerCase()}`;
}

export function buildOnboardingLog({
  employeeId: suppliedId,
  templateName,
  customerId,
  profile,
  matchedRuleNames,
  outcomes,
  startedAt,
  durationMs = 0,
  triggeredBy,
}: {
  customerId: string;
  profile: EmployeeProfile;
  matchedRuleNames: string[];
  employeeId?: string;
  outcomes: SuggestedTarget[];
  templateName?: string;
  startedAt: string;
  durationMs?: number;
  triggeredBy: string;
}): LogEntry {
  const employeeId = suppliedId ?? onboardingEmployeeId(profile);
  const employeeName = employeeFullName(profile);
  const results: LogResult[] = outcomes.map((outcome) => ({
    userId: employeeId,
    name: outcome.name,
    email: outcome.detail,
    status: "applied",
    message: outcome.ruleNames.length
      ? "Added by " + outcome.ruleNames.join(", ")
      : "Added in employee preview",
    targetType: outcome.type,
  }));
  const onboarding: OnboardingLogMeta = {
    employeeId,
    employeeName,
    employeeEmail: profile.email.trim(),
    employeeTitle: profile.title.trim(),
    employeeDepartment: profile.department,
    employeeTeam: profile.team,
    templateName,
    employeeTags: roleTags(profile.tags ?? ""),
    employeeLocation: profile.location,
    employeeEmploymentType: profile.employmentType,
    matchedRuleNames,
  };
  return {
    id: ruleUid("log_onb"),
    customerId,
    kind: "onboarding",
    action: "onboarding-completed",
    name: employeeName,
    detail: [profile.title.trim(), profile.team, profile.department].filter(Boolean).join(" · "),
    templateId: null,
    trigger: "manual",
    triggeredBy,
    startedAt,
    durationMs,
    results,
    onboarding,
  };
}
