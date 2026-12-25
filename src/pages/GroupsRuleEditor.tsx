import { MembershipList } from "../components/MembershipList";
import { RuleStatus } from "./tabs/GroupsRulesTab";
import { roleTags } from "../groupsSpaces";
import { useId, useRef, useState, type FormEvent } from "react";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { RuleValuePicker, conditionOptions } from "./RuleValuePicker";
import { useStore, WORKSPACE_ID } from "../store";
import {
  ATTRIBUTES,
  OPERATORS,
  ruleUid,
  type ConditionOperator,
  type MatchMode,
  type MembershipAttribute,
  type MembershipRule,
  type RuleCondition,
  type TargetType,
} from "../groupsSpaces";
import {
  Modal,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  Select,
} from "../components/ui";

const MAX_CONDITIONS = 12;

interface FormErrors {
  name?: string;
  conditions?: string;
  targets?: string;
}

function blankCondition(): RuleCondition {
  return { id: ruleUid("cond"), attribute: "department", operator: "is", value: "" };
}

export function GroupsRuleEditor({ ruleId }: { ruleId?: string }) {
  const [confirm, setConfirm] = useState(false);
  const {
    data,
    membershipRules,
    saveMembershipRule,
    setMembershipRuleEnabled,
    deleteMembershipRule,
    navigate,
    toast,
  } = useStore();
  const existing = ruleId ? membershipRules.find((rule) => rule.id === ruleId) : undefined;

  const baseId = useId();
  const detailsHeadingId = `${baseId}-details`;
  const whoHeadingId = `${baseId}-who`;
  const targetsHeadingId = `${baseId}-targets`;
  const conditionsErrorId = `${baseId}-conditions-error`;
  const targetsErrorId = `${baseId}-targets-error`;

  const nameRef = useRef<HTMLInputElement>(null);
  const targetsRef = useRef<HTMLElement>(null);
  const conditionInputs = useRef(new Map<string, HTMLInputElement>());

  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [match, setMatch] = useState<MatchMode>(existing?.match === "any" ? "any" : "all");
  const [conditions, setConditions] = useState<RuleCondition[]>(() =>
    existing?.conditions.length
      ? existing.conditions.map((condition) => ({ ...condition }))
      : [blankCondition()],
  );
  const [groupIds, setGroupIds] = useState<string[]>(() => [...(existing?.groupIds ?? [])]);
  const [spaceIds, setSpaceIds] = useState<string[]>(() => [...(existing?.spaceIds ?? [])]);
  const [errors, setErrors] = useState<FormErrors>({});

  const department =
    match === "all"
      ? (conditions
          .find(
            (c) => (c.attribute === "department" || c.attribute === "team") && c.operator === "is",
          )
          ?.value.trim() ?? "")
      : "";
  const atConditionLimit = conditions.length >= MAX_CONDITIONS;

  function clearError(key: keyof FormErrors) {
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  }

  function updateCondition(id: string, patch: Partial<RuleCondition>) {
    setConditions((current) =>
      current.map((condition) => (condition.id === id ? { ...condition, ...patch } : condition)),
    );
    clearError("conditions");
  }

  function addCondition() {
    if (conditions.length >= MAX_CONDITIONS) return;
    const next = blankCondition();
    setConditions((current) => [...current, next]);
    requestAnimationFrame(() => conditionInputs.current.get(next.id)?.focus());
  }

  function removeCondition(id: string) {
    if (conditions.length <= 1) return;
    setConditions((current) => current.filter((condition) => condition.id !== id));
    clearError("conditions");
  }

  function toggleTarget(type: TargetType, id: string) {
    const setIds = type === "group" ? setGroupIds : setSpaceIds;
    setIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
    clearError("targets");
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const nextErrors: FormErrors = {};
    if (!trimmedName) nextErrors.name = "Enter a rule name.";
    const firstEmptyCondition = conditions.find((condition) =>
      condition.operator === "one-of" ? !roleTags(condition.value).length : !condition.value.trim(),
    );
    if (!conditions.length || firstEmptyCondition) {
      nextErrors.conditions = "Fill in each condition or remove any blank ones.";
    }
    if (!groupIds.length && !spaceIds.length) {
      nextErrors.targets = "Select at least one group or space.";
    }
    setErrors(nextErrors);
    if (nextErrors.name) {
      requestAnimationFrame(() => nameRef.current?.focus());
      return;
    }
    if (nextErrors.conditions) {
      const emptyId = firstEmptyCondition?.id;
      requestAnimationFrame(() => {
        if (emptyId) conditionInputs.current.get(emptyId)?.focus();
      });
      return;
    }
    if (nextErrors.targets) {
      requestAnimationFrame(() => {
        targetsRef.current?.focus();
      });
      return;
    }
    const rule: MembershipRule = {
      id: existing?.id ?? ruleUid("rule"),
      name: trimmedName,
      description: description.trim(),
      enabled: existing?.enabled ?? true,
      match,
      conditions: conditions.map((condition) => ({
        id: condition.id,
        attribute: condition.attribute,
        operator: condition.operator,
        value: condition.value.trim(),
      })),
      groupIds,
      spaceIds,
      updatedAt: existing?.updatedAt ?? new Date().toISOString(),
    };
    saveMembershipRule(rule);
    toast(existing ? `Rule “${trimmedName}” saved` : `Rule “${trimmedName}” created`);
    navigate({ name: "groups-rules" });
  }

  if (ruleId && !existing) {
    return (
      <div className="flex min-h-min min-w-0 flex-1 flex-col">
        <Card className="flex flex-1 flex-col justify-center">
          <EmptyState
            icon={<ListChecks className="size-5" />}
            title="Rule not found"
            description="This membership rule may have been deleted."
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-min min-w-0 flex-1 flex-col">
      <Card className="@container flex min-h-min min-w-0 flex-1 flex-col overflow-clip">
        <form onSubmit={handleSubmit} noValidate className="flex min-h-min min-w-0 flex-1 flex-col">
          <div className="page-header flex flex-wrap items-center justify-between gap-3 border-b border-brio-subtle p-4 sm:px-6">
            <div className="min-w-0 flex-1 basis-64">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base font-semibold">
                  {existing ? "Edit rule" : "Create new rule"}
                </h2>
                {existing && <RuleStatus enabled={existing.enabled} />}
              </div>
              <p className="mt-1 text-sm text-brio-muted">
                {existing
                  ? existing.enabled
                    ? "This rule applies to new employees who match its conditions."
                    : "Activate this rule to use it during onboarding."
                  : "Choose which groups and chat spaces to select when a new employee matches this rule."}
              </p>
            </div>
            {existing && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  className="text-brio-danger-ink"
                  icon={<Trash2 className="size-4" />}
                  onClick={() => setConfirm(true)}
                >
                  Delete
                </Button>
                <Button
                  onClick={() => {
                    setMembershipRuleEnabled(existing.id, !existing.enabled);
                    toast(existing.enabled ? "Rule deactivated" : "Rule activated", "info");
                  }}
                >
                  {existing.enabled ? "Deactivate" : "Activate"}
                </Button>
              </div>
            )}
          </div>
          <div className="flex w-full min-w-0 flex-1 flex-col divide-y divide-brio-subtle">
            <section aria-labelledby={detailsHeadingId} className="min-w-0 p-5 sm:p-6">
              <h3 id={detailsHeadingId} className="text-sm font-semibold text-brio-ink">
                Rule details
              </h3>
              <p className="mt-1 text-sm text-brio-muted">
                Give the rule a name that tells other admins who it’s for.
              </p>
              <div className="mt-4 grid min-w-0 gap-4 @min-[40rem]:grid-cols-2">
                <Field label="Rule name" required error={errors.name}>
                  <Input
                    ref={nameRef}
                    aria-label="Rule name"
                    aria-invalid={Boolean(errors.name)}
                    placeholder="e.g. Sales managers"
                    autoComplete="off"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      clearError("name");
                    }}
                  />
                </Field>
                <Field label="Description" optional>
                  <Input
                    aria-label="Description"
                    placeholder="e.g. Give sales managers access to team updates"
                    autoComplete="off"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </Field>
              </div>
            </section>

            <section aria-labelledby={whoHeadingId} className="min-w-0 p-5 sm:p-6">
              <h3 id={whoHeadingId} className="text-sm font-semibold text-brio-ink">
                Who does this rule apply to?
              </h3>
              <p className="mt-1 text-sm text-brio-muted">
                Choose the employee details to check. For example, to include only sales managers,
                set Department to Sales and Role to Sales Manager, then choose “All conditions
                match”.
              </p>
              {(conditions.length > 1 || match === "any") && (
                <label className="mt-4 flex min-w-0 flex-col gap-1.5 @min-[24rem]:w-72">
                  <span className="text-xs font-medium text-brio-muted">Apply when</span>
                  <Select
                    aria-label="Condition match"
                    value={match}
                    onChange={(event) => setMatch(event.target.value === "any" ? "any" : "all")}
                  >
                    <option value="all">All conditions match</option>
                    <option value="any">Any condition matches</option>
                  </Select>
                </label>
              )}

              <ol className="mt-4 flex min-w-0 flex-col gap-3">
                {conditions.map((condition, index) => {
                  const valueInvalid =
                    Boolean(errors.conditions) &&
                    (condition.operator === "one-of"
                      ? !roleTags(condition.value).length
                      : !condition.value.trim());
                  const removeDisabled = conditions.length <= 1;
                  return (
                    <li key={condition.id} className="min-w-0">
                      <div className="rounded-brio-control bg-canvas p-3">
                        <div className="grid min-w-0 grid-cols-1 gap-3 @min-[38rem]:grid-cols-[minmax(11rem,1fr)_minmax(8.5rem,0.8fr)_minmax(0,2fr)_auto] @min-[38rem]:items-end">
                          <label className="flex min-w-0 flex-col gap-1.5">
                            <span className="text-xs font-medium text-brio-muted">
                              Employee detail
                            </span>
                            <Select
                              aria-label={`Attribute for condition ${index + 1}`}
                              value={condition.attribute}
                              onChange={(event) =>
                                updateCondition(condition.id, {
                                  attribute: event.target.value as MembershipAttribute,
                                  operator: event.target.value === "tags" ? "one-of" : "is",
                                  value: "",
                                })
                              }
                            >
                              {ATTRIBUTES.map((attribute) => (
                                <option key={attribute.key} value={attribute.key}>
                                  {attribute.label}
                                </option>
                              ))}
                            </Select>
                          </label>
                          <label className="flex min-w-0 flex-col gap-1.5">
                            <span className="text-xs font-medium text-brio-muted">Match</span>
                            <Select
                              aria-label={`Operator for condition ${index + 1}`}
                              value={condition.operator}
                              onChange={(event) =>
                                updateCondition(condition.id, {
                                  operator: event.target.value as ConditionOperator,
                                })
                              }
                            >
                              {OPERATORS.filter((op) =>
                                condition.attribute === "tags"
                                  ? op.value === "one-of"
                                  : op.value !== "one-of" || condition.attribute === "title",
                              ).map((operator) => (
                                <option key={operator.value} value={operator.value}>
                                  {operator.label}
                                </option>
                              ))}
                            </Select>
                          </label>
                          <RuleValuePicker
                            key={condition.attribute}
                            condition={condition}
                            index={index}
                            options={conditionOptions(
                              condition,
                              department,
                              data.users[WORKSPACE_ID] ?? [],
                              membershipRules,
                            )}
                            inputRef={(node) => {
                              if (node) conditionInputs.current.set(condition.id, node);
                              else conditionInputs.current.delete(condition.id);
                            }}
                            errorId={valueInvalid ? conditionsErrorId : undefined}
                            onChange={(value) => updateCondition(condition.id, { value })}
                          />
                          <IconButton
                            label={`Remove condition ${index + 1}`}
                            title={
                              removeDisabled
                                ? "At least one condition is required"
                                : `Remove condition ${index + 1}`
                            }
                            disabled={removeDisabled}
                            className="justify-self-end @min-[38rem]:mb-1 @min-[38rem]:justify-self-auto"
                            onClick={() => removeCondition(condition.id)}
                          >
                            <Trash2 className="size-4" />
                          </IconButton>
                        </div>
                      </div>
                      {condition.operator === "one-of" && (
                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-brio-muted">
                          <span className="w-full">
                            Separate values with commas. The employee only needs to match one.
                          </span>
                          {roleTags(condition.value).map((tag) => (
                            <button
                              type="button"
                              key={tag}
                              aria-label={"Remove tag " + tag}
                              className="max-w-full [overflow-wrap:anywhere] rounded-full border border-brio-subtle bg-brio-surface px-2.5 py-1 text-brio-ink hover:bg-brio-hover focus-visible:outline-brio-focus"
                              onClick={() =>
                                updateCondition(condition.id, {
                                  value: roleTags(condition.value)
                                    .filter((item) => item !== tag)
                                    .join(", "),
                                })
                              }
                            >
                              {tag} ×
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              {errors.conditions && (
                <p
                  id={conditionsErrorId}
                  role="alert"
                  className="mt-3 text-sm text-brio-danger-ink"
                >
                  {errors.conditions}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <Button
                  icon={<Plus className="size-4" />}
                  disabled={atConditionLimit}
                  onClick={addCondition}
                >
                  Add condition
                </Button>
                <p className="text-xs text-brio-muted" aria-live="polite">
                  {conditions.length} of {MAX_CONDITIONS} conditions
                </p>
              </div>
            </section>

            <section
              ref={targetsRef}
              tabIndex={-1}
              aria-describedby={errors.targets ? targetsErrorId : undefined}
              aria-labelledby={targetsHeadingId}
              className="min-w-0 p-5 sm:p-6"
            >
              <h3 id={targetsHeadingId} className="text-sm font-semibold text-brio-ink">
                Which groups and spaces should they join?
              </h3>
              <p className="mt-1 text-sm text-brio-muted">
                Check the groups and chat spaces employees should join. Select at least one.
              </p>
              {errors.targets && (
                <p id={targetsErrorId} role="alert" className="mt-3 text-sm text-brio-danger-ink">
                  {errors.targets}
                </p>
              )}
              <div className="mt-4 grid min-w-0 gap-4 @min-[44rem]:grid-cols-2">
                <MembershipList
                  type="group"
                  selected={groupIds}
                  onToggle={(id) => toggleTarget("group", id)}
                />
                <MembershipList
                  type="space"
                  selected={spaceIds}
                  onToggle={(id) => toggleTarget("space", id)}
                />
              </div>
            </section>
          </div>

          <div className="shrink-0 border-t border-brio-subtle p-5 sm:px-6">
            <div className="flex w-full flex-wrap items-center justify-end gap-2">
              <Button onClick={() => navigate({ name: "groups-rules" })}>Cancel</Button>
              <Button type="submit" variant="primary">
                {existing ? "Save changes" : "Create rule"}
              </Button>
            </div>
          </div>
        </form>
        {confirm && existing && (
          <Modal
            open
            title="Delete rule?"
            onClose={() => setConfirm(false)}
            footer={
              <>
                <Button data-dialog-autofocus onClick={() => setConfirm(false)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    deleteMembershipRule(existing.id);
                    toast("Rule deleted", "info");
                    navigate({ name: "groups-rules" });
                  }}
                >
                  Delete rule
                </Button>
              </>
            }
          >
            Delete <strong className="[overflow-wrap:anywhere]">{existing.name}</strong>? Existing
            employees will keep their groups and chat spaces.
          </Modal>
        )}
      </Card>
    </div>
  );
}
