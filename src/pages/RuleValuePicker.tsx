import { useId, useRef, useState, type Ref } from "react";
import { ChevronDown, Check } from "lucide-react";
import { Input } from "../components/ui";
import {
  attributeDefinition,
  roleTags,
  type RuleCondition,
  type MembershipRule,
} from "../groupsSpaces";
import { departmentRoles } from "./departmentRoles";
import type { DirectoryUser } from "../data";

export function conditionOptions(
  condition: RuleCondition,
  department: string,
  users: DirectoryUser[],
  rules: MembershipRule[],
) {
  const key = condition.attribute;
  const values = new Set<string>();
  const add = (items: readonly (string | undefined)[]) => {
    for (const item of items) if (item?.trim()) values.add(item.trim());
  };
  const sameDepartment = (name: string) => name.toLowerCase() === department.toLowerCase();
  if (key === "title") {
    const roles = Object.entries(departmentRoles).find(([name]) => sameDepartment(name))?.[1];
    add(roles ?? Object.values(departmentRoles).flat());
    add(["Intern"]);
    add(
      users.filter((user) => !roles || sameDepartment(user.department)).map((user) => user.title),
    );
    if (!roles) add(attributeDefinition(key).values);
  } else {
    add(attributeDefinition(key).values);
    if (key === "department" || key === "team") {
      add(Object.keys(departmentRoles));
      add(users.map((user) => user.department));
    }
    if (key === "tags") {
      add(users.flatMap((user) => user.tags ?? []));
      add(["Platform", "Mobile", "Front-end", "Back-end", "Leadership", "Support"]);
    } else add(users.map((user) => user[key]));
  }
  for (const rule of rules) {
    if (
      key === "title" &&
      department &&
      rule.match === "all" &&
      rule.conditions.some(
        (c) =>
          (c.attribute === "department" || c.attribute === "team") &&
          c.operator === "is" &&
          !sameDepartment(c.value),
      )
    )
      continue;
    for (const c of rule.conditions) {
      if (c.attribute === key && c.operator !== "contains")
        add(c.operator === "one-of" ? roleTags(c.value) : [c.value]);
    }
  }
  return [...values].sort((a, b) => a.localeCompare(b));
}

export function RuleValuePicker({
  condition,
  options,
  index,
  inputRef,
  errorId,
  onChange,
}: {
  condition: RuleCondition;
  options: string[];
  index: number;
  inputRef: Ref<HTMLInputElement>;
  errorId?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [filter, setFilter] = useState("");
  const multiple = condition.operator === "one-of";
  const visible = options.filter((option) => option.toLowerCase().includes(filter.toLowerCase()));
  const selected = multiple ? roleTags(condition.value) : [condition.value];
  function show(query = "") {
    setFilter(query);
    setActive(-1);
    setOpen(true);
    requestAnimationFrame(() => list.current?.scrollIntoView?.({ block: "nearest" }));
  }
  function choose(option: string) {
    if (multiple) {
      const previous = filter ? roleTags(condition.value.replace(/[^,;\n/]*$/, "")) : selected;
      onChange(
        previous.includes(option)
          ? previous.filter((v) => v !== option).join(", ")
          : [...previous, option].join(", "),
      );
    } else onChange(option);
    setOpen(false);
  }
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-brio-muted">
        Value
      </label>
      <div className="relative">
        <Input
          id={id}
          ref={inputRef}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? id + "-list" : undefined}
          aria-activedescendant={open && active >= 0 ? id + "-" + active : undefined}
          aria-label={`Value for condition ${index + 1}`}
          aria-invalid={!!errorId}
          aria-describedby={errorId}
          placeholder={attributeDefinition(condition.attribute).placeholder}
          autoComplete="off"
          className="pr-10"
          value={condition.value}
          onClick={() => show()}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            const value = event.target.value;
            onChange(value);
            show(
              multiple
                ? value
                    .split(/[,;\n/]/)
                    .at(-1)!
                    .trim()
                : value.trim(),
            );
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              event.preventDefault();
              setOpen(false);
            }
            if (event.key === "Enter" && open) {
              event.preventDefault();
              if (visible[active]) choose(visible[active]);
              else setOpen(false);
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!open) show();
              const length = open ? visible.length : options.length;
              if (!length) return;
              const next =
                !open || active < 0
                  ? event.key === "ArrowDown"
                    ? 0
                    : length - 1
                  : (active + (event.key === "ArrowDown" ? 1 : -1) + length) % length;
              setActive(next);
              requestAnimationFrame(() =>
                list.current?.children[next]?.scrollIntoView?.({ block: "nearest" }),
              );
            }
          }}
        />
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brio-muted"
        />
        {open && (
          <ul
            id={id + "-list"}
            ref={list}
            role="listbox"
            aria-label={attributeDefinition(condition.attribute).label}
            aria-multiselectable={multiple}
            className="absolute top-full z-10 mt-1 w-full brio-picker"
          >
            {visible.map((option, i) => (
              <li
                key={option}
                id={id + "-" + i}
                role="option"
                aria-selected={selected.includes(option)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-brio-control px-3 py-2 [overflow-wrap:anywhere] hover:bg-brio-hover ${active === i ? "bg-brio-hover" : ""}`}
              >
                {option}
                {selected.includes(option) && <Check aria-hidden className="size-4 shrink-0" />}
              </li>
            ))}
            {!visible.length && (
              <li className="px-3 py-2 text-brio-muted">No matches. You can use your own value.</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
