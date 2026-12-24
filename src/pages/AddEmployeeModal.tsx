import { useState, type FormEvent } from "react";
import { uid, type DirectoryUser } from "../data";
import { uniqueRoles } from "../departmentSetup";
import { departmentRoles } from "./departmentRoles";
import { MembershipChecklist } from "../components/MembershipChecklist";

import { Button, Modal, Field, Input, Select } from "../components/ui";
import { useCustomer, useStore, WORKSPACE_ID } from "../store";
import {
  DEPARTMENTS,
  GROUP_CATALOG,
  SPACE_CATALOG,
  type SuggestedTarget,
  buildOnboardingLog,
  evaluateRules,
  suggestWorkEmail,
} from "../groupsSpaces";

const empty = {
  firstName: "",
  lastName: "",
  email: "",
  title: "",
  department: "",
};
type Key = keyof typeof empty;

export function AddEmployeeModal({
  onClose,
  employee,
}: {
  onClose: () => void;
  employee?: DirectoryUser;
}) {
  const {
    agent,
    accessGrants,
    membershipRules,
    teamTemplates,
    createEmployee,
    updateEmployee,

    toast,
  } = useStore();
  const { customer, users } = useCustomer(WORKSPACE_ID);
  const domain = customer?.domain ?? "brio.example";
  const [form, setForm] = useState(
    employee
      ? {
          firstName: employee.firstName,
          lastName: employee.lastName,
          email: employee.email,
          department: employee.department,
          title: employee.title,
        }
      : empty,
  );
  const emailLocked =
    !!employee &&
    (employee.email.toLowerCase() === agent?.email.toLowerCase() ||
      accessGrants.some((grant) => grant.email === employee.email.toLowerCase()));
  const sameDepartment = employee && employee.department === form.department;
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [customEmail, setCustomEmail] = useState(!!employee);

  const [customRole, setCustomRole] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const departments = uniqueRoles([
    ...teamTemplates.map((t) => t.name),
    ...DEPARTMENTS,
    ...users.map((u) => u.department),
  ]).sort();
  const template = teamTemplates.find(
    (t) => t.name.toLowerCase() === form.department.toLowerCase(),
  );
  const roles = uniqueRoles([
    ...(template?.roles ??
      (Object.prototype.hasOwnProperty.call(departmentRoles, form.department)
        ? departmentRoles[form.department]
        : [])),
    ...users.filter((u) => u.department === form.department).map((u) => u.title),
    "Intern",
  ]).sort();
  const departmentIds = new Set([...(template?.groupIds ?? []), ...(template?.spaceIds ?? [])]);
  const tags = template?.tags ?? [];
  const profile = {
    ...form,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim().toLowerCase(),
    title: form.title.trim(),
    team: form.department,
    tags: tags.join(", "),
    location: employee?.location ?? "",
    employmentType: employee?.employmentType ?? "",
  };

  const evaluation = evaluateRules(
    profile,
    template ? membershipRules.filter((rule) => rule.departmentId === template.id) : [],
    template,
  );
  const roleIds = new Set(
    evaluation.matchedRules.flatMap((rule) => [...rule.groupIds, ...rule.spaceIds]),
  );
  const useSavedMemberships = sameDepartment && (employee.groupIds || employee.spaceIds);
  const baseline = new Set(
    useSavedMemberships
      ? [...(employee.groupIds ?? []), ...(employee.spaceIds ?? [])]
      : evaluation.suggested.map((item) => item.id),
  );
  const included = (id: string) => overrides[id] ?? baseline.has(id);
  const memberships: SuggestedTarget[] = evaluation.suggested.filter((item) => included(item.id));
  for (const [type, catalog] of [
    ["group", GROUP_CATALOG],
    ["space", SPACE_CATALOG],
  ] as const) {
    for (const target of catalog) {
      if (included(target.id) && !memberships.some((item) => item.id === target.id))
        memberships.push({ ...target, type, ruleIds: [], ruleNames: [] });
    }
  }
  const groupIds = memberships.filter((item) => item.type === "group").map((item) => item.id);
  const spaceIds = memberships.filter((item) => item.type === "space").map((item) => item.id);
  function update(key: Key, value: string) {
    const next = { ...form, [key]: value };
    if (key === "department") {
      next.title = "";
      setCustomRole(false);
    }
    if (key === "email") setCustomEmail(true);
    if (!customEmail && (key === "firstName" || key === "lastName"))
      next.email = suggestWorkEmail(next.firstName, next.lastName, domain);
    if (key === "department") setOverrides({});
    setForm(next);
    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
      ...(next.email !== form.email ? { email: undefined } : {}),
    }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid: typeof errors = {};
    if (!profile.firstName) invalid.firstName = "Enter a first name.";
    if (!profile.lastName) invalid.lastName = "Enter a last name.";
    if (
      !/^[^@\s]+@[^@\s]+$/.test(profile.email) ||
      (!emailLocked && !profile.email.endsWith("@" + domain.toLowerCase()))
    )
      invalid.email = "Use a valid @" + domain + " address.";
    else if (
      users.some((user) => user.id !== employee?.id && user.email.toLowerCase() === profile.email)
    )
      invalid.email = "This address is already in the directory.";
    if (!profile.department) invalid.department = "Select a department.";
    if (!profile.title) invalid.title = customRole ? "Enter a job title." : "Select a role.";
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      document
        .getElementById(
          first === "title" && customRole ? "employee-custom-role" : "employee-" + first,
        )
        ?.focus();
      return;
    }
    if (employee) {
      updateEmployee({
        ...employee,
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        department: profile.department,
        title: profile.title,
        ...(employee.department === profile.department ? {} : { team: profile.department, tags }),
        groupIds,
        spaceIds,
      });
      toast("Employee details saved.");
      onClose();
      return;
    }
    const id = uid("employee");
    const log = buildOnboardingLog({
      employeeId: id,
      customerId: WORKSPACE_ID,
      profile,
      matchedRuleNames: evaluation.matchedRules.map((rule) => rule.name),
      templateName: template?.name,
      outcomes: memberships,
      startedAt: new Date().toISOString(),
      triggeredBy: agent?.email ?? "",
    });
    createEmployee(
      {
        ...profile,
        id,
        tags,
        groupIds,
        spaceIds,
        status: "active",
        orgUnit: "/",
        phone: "",
        mobile: "",
      },
      log,
    );
    toast(
      profile.email +
        " added to the demo directory, " +
        groupIds.length +
        " " +
        (groupIds.length === 1 ? "group" : "groups") +
        " and " +
        spaceIds.length +
        " " +
        (spaceIds.length === 1 ? "space" : "spaces") +
        ".",
    );
    onClose();
  }
  function field(key: Key, label: string, placeholder: string) {
    const id = "employee-" + key;
    return (
      <Field key={key} label={label} required error={errors[key]}>
        <Input
          id={id}
          readOnly={key === "email" && emailLocked}
          title={key === "email" && emailLocked ? "Email is linked to ACP access" : undefined}
          className={key === "email" && emailLocked ? "bg-brio-hover text-brio-muted" : undefined}
          data-dialog-autofocus={key === "firstName" || undefined}
          type={key === "email" ? "email" : "text"}
          placeholder={placeholder}
          value={form[key]}
          aria-invalid={!!errors[key]}
          onChange={(event) => update(key, event.target.value)}
        />
      </Field>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={employee ? "Edit employee" : "Onboard employee"}
      width="max-w-[76rem] [&_.brio-dialog-body]:@container"
      footer={
        <>
          <span
            className="mr-auto w-full self-center text-xs text-brio-muted sm:w-auto"
            aria-live="polite"
          >
            {groupIds.length} {groupIds.length === 1 ? "group" : "groups"} · {spaceIds.length}{" "}
            {spaceIds.length === 1 ? "space" : "spaces"}
            <span className="ml-3">Demo only · Saved in this browser</span>
          </span>
          <Button className="max-sm:px-3" onClick={onClose}>
            Cancel
          </Button>
          <Button className="max-sm:px-3" variant="primary" type="submit" form="add-employee">
            {employee ? "Save changes" : "Add to directory"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="min-w-0">
          <form
            id="add-employee"
            aria-label="Employee details"
            noValidate
            onSubmit={submit}
            className="grid gap-3"
          >
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {field("firstName", "First name", "First name")}
              {field("lastName", "Last name", "Last name")}
              <div className="sm:col-span-2 md:col-span-1">
                {field(
                  "email",
                  employee
                    ? emailLocked
                      ? "Work email (read-only)"
                      : "Work email"
                    : "Create email",
                  "name@" + domain,
                )}
              </div>
            </div>
            <div
              className={
                customRole
                  ? "grid gap-4 sm:grid-cols-2 md:grid-cols-3"
                  : "grid gap-4 sm:grid-cols-2"
              }
            >
              <Field label="Department" required error={errors.department}>
                <Select
                  id="employee-department"
                  aria-invalid={!!errors.department}
                  value={form.department}
                  onChange={(event) => update("department", event.target.value)}
                >
                  <option value="">Select department</option>
                  {departments.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Role" required error={customRole ? undefined : errors.title}>
                <Select
                  id="employee-title"
                  disabled={!form.department}
                  aria-invalid={!customRole && !!errors.title}
                  value={customRole ? "__custom" : form.title}
                  onChange={(event) => {
                    const value = event.target.value;
                    setCustomRole(value === "__custom");
                    update("title", value === "__custom" ? "" : value);
                  }}
                >
                  <option value="">Select role</option>
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                  <option value="__custom">Other</option>
                </Select>
              </Field>
              {customRole && (
                <div className="sm:col-span-2 md:col-span-1">
                  <Field label="Job title" required error={errors.title}>
                    <Input
                      id="employee-custom-role"
                      value={form.title}
                      onChange={(e) => update("title", e.target.value)}
                      placeholder="Enter job title"
                      aria-invalid={!!errors.title}
                    />
                  </Field>
                </div>
              )}
            </div>
          </form>
        </div>
        <MembershipChecklist
          key={form.department}
          selected={new Set(memberships.map((item) => item.id))}
          departmentIds={useSavedMemberships ? undefined : departmentIds}
          roleIds={useSavedMemberships ? undefined : roleIds}
          description={
            useSavedMemberships
              ? "Review or change this employee’s memberships."
              : form.department
                ? "Department defaults and matching role memberships are selected. Adjust them for this employee."
                : "Choose a department and role to select memberships automatically."
          }
          onReset={Object.keys(overrides).length ? () => setOverrides({}) : undefined}
          onChange={(_, id, checked) => {
            setOverrides((current) => {
              const next = { ...current };
              if (checked === baseline.has(id)) delete next[id];
              else next[id] = checked;
              return next;
            });
          }}
        />
      </div>
    </Modal>
  );
}
