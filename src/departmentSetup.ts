import { ruleUid, roleTags, type MembershipRule, type TeamTemplate } from "./groupsSpaces";
import { departmentRoles } from "./pages/departmentRoles";

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export function departmentOf(rule: MembershipRule) {
  if (rule.match === "any" && rule.conditions.length > 1) return undefined;
  return rule.conditions
    .find((c) => ["department", "team"].includes(c.attribute) && c.operator === "is")
    ?.value.trim();
}
export function belongsTo(rule: MembershipRule, name: string) {
  return sameName(departmentOf(rule) ?? "", name);
}
export function uniqueRoles(values: string[]) {
  return values.filter((v, i) => v && values.findIndex((x) => sameName(x, v)) === i);
}
export function rolesFor(department: TeamTemplate, rules: MembershipRule[]) {
  return uniqueRoles([
    ...(department.roles ??
      (Object.prototype.hasOwnProperty.call(departmentRoles, department.name)
        ? departmentRoles[department.name]
        : [])),
    ...rules
      .filter((r) => belongsTo(r, department.name))
      .flatMap((r) =>
        r.conditions.flatMap((c) =>
          c.attribute !== "title"
            ? []
            : c.operator === "is"
              ? [c.value]
              : c.operator === "one-of"
                ? roleTags(c.value)
                : [],
        ),
      ),
  ]);
}

export function departmentSetup(
  templates: TeamTemplate[],
  rules: MembershipRule[],
  migrated = false,
) {
  if (migrated) return { departments: templates, rules };
  const departments = templates.map((t) => ({ ...t }));
  // Keep conditional access dormant. Only unconditional department assignments are safe to share.
  for (const rule of rules) {
    const name = departmentOf(rule);
    if (!name) continue;
    let department = departments.find((t) => sameName(t.name, name));
    if (!department) {
      department = { id: "dept_" + rule.id, name, tags: [], groupIds: [], spaceIds: [] };
      departments.push(department);
    }
    if (rule.enabled && rule.conditions.length === 1) {
      for (const key of ["groupIds", "spaceIds"] as const)
        department[key] = [...new Set([...department[key], ...rule[key]])];
    }
  }
  return { departments: departments.map((t) => ({ ...t, roles: rolesFor(t, rules) })), rules };
}

export function ruleRole(rule: MembershipRule) {
  return rule.conditions.find((c) => c.attribute === "title")?.value ?? "";
}

export function onboardingRule(
  department: TeamTemplate,
  role: string,
  groupIds: string[],
  spaceIds: string[],
  id = ruleUid("rule"),
): MembershipRule {
  const conditions: MembershipRule["conditions"] = [
    { id: id + "_department", attribute: "department", operator: "is", value: department.name },
  ];
  if (role) conditions.push({ id: id + "_role", attribute: "title", operator: "is", value: role });
  return {
    id,
    departmentId: department.id,
    name: department.name + " · " + (role || "All roles"),
    description: "",
    enabled: true,
    match: "all",
    conditions,
    groupIds,
    spaceIds,
    updatedAt: new Date().toISOString(),
  };
}

export function onboardingSetup(
  templates: TeamTemplate[],
  rules: MembershipRule[],
  migrated = false,
) {
  const setup = departmentSetup(templates, rules, migrated);
  // Move the previous editor's active department-wide rules back into department defaults.
  const departments = setup.departments.map((department) => {
    const defaults = rules.filter(
      (rule) => rule.departmentId === department.id && rule.enabled && !ruleRole(rule),
    );
    return {
      ...department,
      groupIds: [
        ...new Set([...department.groupIds, ...defaults.flatMap((rule) => rule.groupIds)]),
      ],
      spaceIds: [
        ...new Set([...department.spaceIds, ...defaults.flatMap((rule) => rule.spaceIds)]),
      ],
    };
  });
  const roleRules = rules.filter((rule) => !rule.departmentId || ruleRole(rule));
  const linkedRules = new Map<string, MembershipRule>();
  for (const rule of roleRules) {
    if (
      rule.departmentId ||
      !rule.conditions.some((c) => c.attribute === "department") ||
      rule.match !== "all" ||
      rule.conditions.length !== 2 ||
      !rule.conditions.every((c) => c.operator === "is")
    )
      continue;
    const department = departments.find((d) => belongsTo(rule, d.name));
    if (department && department.roles?.some((role) => sameName(role, ruleRole(rule)))) {
      // Existing demo data only applied rules explicitly linked by the previous workflow.
      linkedRules.set(rule.id, {
        ...rule,
        departmentId: department.id,
        enabled: rule.enabled && !migrated,
      });
    }
  }
  return { departments, rules: roleRules.map((rule) => linkedRules.get(rule.id) ?? rule) };
}
