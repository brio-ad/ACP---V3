import { useId, useState, type FormEvent } from "react";
import { Button, Field, Input } from "../components/ui";
import { MembershipChecklist } from "../components/MembershipChecklist";
import { RecordsHeading, RecordsPage } from "../components/RecordsTable";
import { DEPARTMENTS, roleTags, ruleUid } from "../groupsSpaces";
import { ruleRole, rolesFor, sameName, uniqueRoles } from "../departmentSetup";
import { useCustomer, useStore, WORKSPACE_ID } from "../store";

export function DepartmentEditor({ departmentId }: { departmentId?: string }) {
  const { teamTemplates, membershipRules, saveTeamTemplate, navigate, toast } = useStore();
  const department = teamTemplates.find((t) => t.id === departmentId);
  const onClose = () => navigate({ name: "groups-rules", entryId: departmentId });
  const { users } = useCustomer(WORKSPACE_ID);
  const [name, setName] = useState(department?.name ?? "");
  const [input, setInput] = useState(department ? rolesFor(department, []).join(", ") : "");
  const formId = useId();
  const [error, setError] = useState<{ field: "name" | "roles"; message: string }>();
  const [targets, setTargets] = useState({
    groupIds: department?.groupIds ?? [],
    spaceIds: department?.spaceIds ?? [],
  });
  const roles = uniqueRoles(roleTags(input));
  const taken = (value: string) =>
    teamTemplates.some((t) => t.id !== department?.id && sameName(t.name, value));
  const options = [...new Set([...DEPARTMENTS, ...users.map((u) => u.department)])].filter(
    (v) => v && !taken(v),
  );
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return setError({ field: "name", message: "Enter a department name." });
    if (taken(value))
      return setError({ field: "name", message: "This department already exists." });
    if (!roles.length) return setError({ field: "roles", message: "Enter at least one role." });
    const used =
      department &&
      membershipRules.find(
        (r) =>
          r.departmentId === department.id &&
          ruleRole(r) &&
          !roles.some((role) => sameName(role, ruleRole(r))),
      );
    if (used)
      return setError({
        field: "roles",
        message: "Edit or delete the rule for " + ruleRole(used) + " before removing this role.",
      });
    const id = department?.id ?? ruleUid("team");
    saveTeamTemplate({
      id,
      name: value,
      roles,
      tags: department?.tags ?? [],
      ...targets,
    });
    navigate({ name: "groups-rules", entryId: id });
    toast(department ? "Department saved" : "Department created");
  }
  if (departmentId && !department)
    return (
      <RecordsPage>
        <p className="p-6">Department not found</p>
      </RecordsPage>
    );
  return (
    <RecordsPage>
      <div className="records-toolbar shrink-0">
        <RecordsHeading
          title={department ? "Edit department" : "Create department"}
          description="Set the department’s roles and default memberships for onboarding."
        />
      </div>
      <form
        id={formId}
        onSubmit={submit}
        className="flex min-h-40 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-5 [contain:size]"
        onChange={() => setError(undefined)}
      >
        <div className="grid shrink-0 gap-4 @min-[42rem]:grid-cols-[2fr_3fr]">
          <Field
            label="Department name"
            required
            error={error?.field === "name" ? error.message : undefined}
          >
            <Input
              aria-invalid={error?.field === "name"}
              list="departments"
              value={name}
              placeholder="e.g. Facility Management"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <datalist id="departments">
            {options.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <Field
            label="Roles"
            required
            hint="Separate role names with commas."
            error={error?.field === "roles" ? error.message : undefined}
          >
            <Input
              aria-invalid={error?.field === "roles"}
              value={input}
              placeholder="Security, House Keeping, Maintenance"
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
        </div>
        <MembershipChecklist
          fillHeight
          selected={new Set([...targets.groupIds, ...targets.spaceIds])}
          description="Select the groups and chat spaces that everyone in this department should join by default."
          onChange={(type, id, checked) => {
            const key = type === "group" ? "groupIds" : "spaceIds";
            setTargets((current) => ({
              ...current,
              [key]: checked ? [...current[key], id] : current[key].filter((value) => value !== id),
            }));
          }}
        />
      </form>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-brio-subtle px-5 py-3">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" type="submit" form={formId}>
          {department ? "Save changes" : "Save department"}
        </Button>
      </div>
    </RecordsPage>
  );
}
