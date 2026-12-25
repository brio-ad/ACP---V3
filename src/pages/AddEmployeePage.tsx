import { useState, type FormEvent } from "react";
import { AttributeModal } from "./AttributeModal";
import { departmentRoles } from "./departmentRoles";
import { MembershipList } from "../components/MembershipList";
import { Plus, X } from "lucide-react";

import { Button, Card, IconButton, Textarea, Field, Input, Select } from "../components/ui";
import { useCustomer, useStore, WORKSPACE_ID } from "../store";
import {
  DEPARTMENTS,
  GROUP_CATALOG,
  SPACE_CATALOG,
  type SuggestedTarget,
  buildOnboardingLog,
  evaluateRules,
  onboardingEmployeeId,
  roleTags,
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

export function AddEmployeePage() {
  const { agent, createEmployee, membershipRules, toast, navigate, data } = useStore();
  const onClose = () => navigate({ name: "customer", id: WORKSPACE_ID, tab: "directory" });
  const savedAttributes = data.employeeAttributes ?? [];
  const [attributes, setAttributes] = useState(savedAttributes);
  const [fieldErrors, setFieldErrors] = useState(new Map<string, string>());
  const [addingAttribute, setAddingAttribute] = useState(false);
  const { customer, users } = useCustomer(WORKSPACE_ID);
  const domain = customer?.domain ?? "brio.example";
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [customEmail, setCustomEmail] = useState(false);

  const [customRole, setCustomRole] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const conditions = membershipRules
    .filter((rule) => rule.enabled)
    .flatMap((rule) => rule.conditions);
  const departments = [
    ...new Set(
      [
        ...DEPARTMENTS,
        ...users.map((user) => user.department),
        ...conditions
          .filter(
            (c) => (c.attribute === "department" || c.attribute === "team") && c.operator === "is",
          )
          .map((c) => c.value),
      ].filter(Boolean),
    ),
  ].sort();

  const roles = [
    ...new Set(
      [
        "Intern",
        ...(Object.prototype.hasOwnProperty.call(departmentRoles, form.department)
          ? departmentRoles[form.department]
          : []),
        ...membershipRules
          .filter(
            (rule) =>
              rule.enabled &&
              rule.conditions.every(
                (c) =>
                  !(["team", "department"].includes(c.attribute) && c.operator === "is") ||
                  c.value.toLowerCase() === form.department.toLowerCase(),
              ),
          )
          .flatMap((rule) =>
            rule.conditions
              .filter(
                (c) => c.attribute === "title" && (c.operator === "is" || c.operator === "one-of"),
              )
              .flatMap((c) => roleTags(c.value)),
          ),
        ...users.filter((user) => user.department === form.department).map((user) => user.title),
      ].filter(Boolean),
    ),
  ].sort();
  const profile = {
    ...form,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim().toLowerCase(),
    title: form.title.trim(),
    team: form.department,
    tags: "",
    location: "",
    employmentType: "",
  };

  const evaluation = evaluateRules(profile, profile.department ? membershipRules : []);
  const memberships: SuggestedTarget[] = evaluation.suggested.filter(
    (item) => overrides[item.id] !== false,
  );
  for (const [type, catalog] of [
    ["group", GROUP_CATALOG],
    ["space", SPACE_CATALOG],
  ] as const) {
    for (const target of catalog) {
      if (overrides[target.id] && !memberships.some((item) => item.id === target.id))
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
    if (key === "title") {
      // Keep exclusions, but never carry extra access into a different role.
      setOverrides((current) =>
        Object.fromEntries(Object.entries(current).filter(([, include]) => !include)),
      );
    }
    setForm(next);
    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
      ...(next.email !== form.email ? { email: undefined } : {}),
    }));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid: typeof errors = {};
    if (!profile.firstName) invalid.firstName = "Enter a first name.";
    if (!profile.lastName) invalid.lastName = "Enter a last name.";
    if (
      !/^[^@\s]+@[^@\s]+$/.test(profile.email) ||
      !profile.email.endsWith("@" + domain.toLowerCase())
    )
      invalid.email = "Use a valid @" + domain + " address.";
    else if (users.some((user) => user.email.toLowerCase() === profile.email))
      invalid.email = "This address is already in the directory.";
    if (!profile.department) invalid.department = "Select a department.";
    if (!profile.title) invalid.title = customRole ? "Enter a job title." : "Select a role.";
    const formElement = event.currentTarget;
    const problems = new Map<string, string>();
    const customAttributes = attributes.map(({ name, required }, index) => {
      const control = formElement.elements.namedItem("attribute-" + index) as
        | HTMLInputElement
        | HTMLTextAreaElement;
      const value = control.value.trim();
      if (control.validity.badInput) problems.set(name, control.validationMessage);
      else if (required && !value) problems.set(name, "This field is required.");
      else if (!control.validity.valid) problems.set(name, control.validationMessage);
      return { name, value };
    });
    setFieldErrors(problems);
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
    if (problems.size) {
      const index = attributes.findIndex((field) => problems.has(field.name));
      (formElement.elements.namedItem("attribute-" + index) as HTMLElement).focus();
      return;
    }
    const id = onboardingEmployeeId(profile);
    const log = buildOnboardingLog({
      employeeId: id,
      customerId: WORKSPACE_ID,
      profile,
      matchedRuleNames: evaluation.matchedRules.map((rule) => rule.name),
      outcomes: memberships,
      startedAt: new Date().toISOString(),
      triggeredBy: agent?.email ?? "",
    });
    createEmployee(
      {
        ...profile,
        id,
        customAttributes,
        tags: [],
        groupIds,
        spaceIds,
        status: "active",
        orgUnit: "/",
        phone: "",
        mobile: "",
      },
      log,
      attributes,
    );
    toast(
      profile.email +
        " added to the directory, " +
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
          type={key === "email" ? "email" : "text"}
          placeholder={placeholder}
          value={form[key]}
          aria-invalid={!!errors[key]}
          onChange={(event) => update(key, event.target.value)}
        />
      </Field>
    );
  }

  const selected = new Set([...groupIds, ...spaceIds]);
  const matched = new Set(evaluation.suggested.map((t) => t.id));
  function toggleMembership(id: string) {
    const checked = !selected.has(id);
    setOverrides((current) => {
      const next = { ...current };
      if (checked === matched.has(id)) delete next[id];
      else next[id] = checked;
      return next;
    });
  }
  return (
    <Card className="@container flex min-h-min min-w-0 flex-1 flex-col overflow-clip">
      <header className="page-header border-b border-brio-subtle p-4 sm:px-6">
        <h1 className="text-base font-semibold">Add Employee</h1>
        <p className="mt-1 text-sm text-brio-muted">
          Enter the employee’s details and review which groups and chat spaces they’ll join.
        </p>
      </header>
      <form id="add-employee" noValidate onSubmit={submit} className="divide-y divide-brio-subtle">
        <section className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Employee details</h2>
            <Button
              variant="ghost"
              size="sm"
              className="shadow-none!"
              icon={<Plus className="size-4" />}
              onClick={() => setAddingAttribute(true)}
            >
              Add custom attribute
            </Button>
          </div>
          <div className="grid gap-4 @min-[36rem]:grid-cols-2 @min-[52rem]:grid-cols-6 @min-[52rem]:[&>label]:col-span-2">
            {field("firstName", "First name", "First name")}
            {field("lastName", "Last name", "Last name")}
            <div className="@min-[36rem]:col-span-2">
              {field("email", "Email", "name@" + domain)}
            </div>
          </div>
          <div className="mt-4 grid gap-4 @min-[36rem]:grid-cols-2">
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
              <div className="@min-[36rem]:col-span-2">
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

          {attributes.length > 0 && (
            <div className="mt-4 grid gap-4 @min-[36rem]:grid-cols-2 @min-[52rem]:grid-cols-3">
              {attributes.map(({ name, type, required }, index) => {
                const error = fieldErrors.get(name);
                const props = {
                  name: "attribute-" + index,
                  required,
                  "aria-invalid": !!error,
                  onChange: () => {
                    if (error) {
                      const next = new Map(fieldErrors);
                      next.delete(name);
                      setFieldErrors(next);
                    }
                  },
                };
                return (
                  <div
                    key={name}
                    className={
                      "flex min-w-0 items-start gap-1 [overflow-wrap:anywhere] [&>label]:flex-1 " +
                      (type === "multiline" ? "col-span-full" : "")
                    }
                  >
                    <Field label={name} required={required} error={error}>
                      {type === "multiline" ? (
                        <Textarea {...props} rows={3} className="resize-y" />
                      ) : (
                        <Input
                          {...props}
                          type={type}
                          step={type === "number" ? "any" : undefined}
                          onClick={
                            type === "date" || type === "time"
                              ? (e) => {
                                  const input = e.currentTarget;
                                  if (e.isTrusted && window.self === window.top)
                                    input.showPicker?.();
                                }
                              : undefined
                          }
                        />
                      )}
                    </Field>
                    {index >= savedAttributes.length && (
                      <IconButton
                        label={"Remove " + name}
                        className="mt-7"
                        onClick={() => {
                          setAttributes(attributes.filter((field) => field.name !== name));
                          props.onChange();
                        }}
                      >
                        <X className="size-4" />
                      </IconButton>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </form>
      <section className="min-w-0 flex-1 border-t border-brio-subtle p-5 sm:p-6">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Groups and chat spaces</h2>
          {Object.keys(overrides).length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setOverrides({})}>
              Reset selection
            </Button>
          )}
        </div>
        <p className="mt-1 text-sm text-brio-muted">
          Assignment rules suggest memberships. You can change them for this employee.
        </p>
        <div className="mt-4 grid min-w-0 gap-4 @min-[44rem]:grid-cols-2">
          <MembershipList
            type="group"
            selected={groupIds}
            suggested={matched}
            onToggle={toggleMembership}
          />
          <MembershipList
            type="space"
            selected={spaceIds}
            suggested={matched}
            onToggle={toggleMembership}
          />
        </div>
      </section>
      <footer className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-brio-subtle bg-brio-surface p-4 sm:px-6">
        <span
          className="mr-auto w-full self-center text-xs text-brio-muted sm:w-auto"
          aria-live="polite"
        >
          {groupIds.length} {groupIds.length === 1 ? "group" : "groups"} · {spaceIds.length}{" "}
          {spaceIds.length === 1 ? "space" : "spaces"}
        </span>
        <Button className="max-sm:px-3" onClick={onClose}>
          Cancel
        </Button>
        <Button className="max-sm:px-3" variant="primary" type="submit" form="add-employee">
          Add to directory
        </Button>
      </footer>
      {addingAttribute && (
        <AttributeModal
          names={attributes.map((field) => field.name)}
          onClose={() => setAddingAttribute(false)}
          onAdd={(fields) => {
            setAttributes([...attributes, ...fields]);
            setAddingAttribute(false);
          }}
        />
      )}
    </Card>
  );
}
