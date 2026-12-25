import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Field, IconButton, Input, Modal, Select } from "../components/ui";
import { attributeTypes, uid, type EmployeeAttribute } from "../data";

function newRow() {
  return {
    id: uid("attribute"),
    name: "",
    type: "text" as EmployeeAttribute["type"],
    required: false,
  };
}
const standardNames = ["First name", "Last name", "Email", "Department", "Role", "Job title"];

export function AttributeModal({
  names,
  onClose,
  onAdd,
}: {
  names: string[];
  onClose: () => void;
  onAdd: (fields: EmployeeAttribute[]) => void;
}) {
  const [rows, setRows] = useState(() => [newRow()]);
  const [submitted, setSubmitted] = useState(false);
  const fields = rows.map(({ name, type, required }) => ({
    name: name.trim().replace(/\s+/g, " "),
    type,
    required,
  }));
  const used = new Set([...standardNames, ...names].map((name) => name.toLowerCase()));
  const errors = fields.map(({ name }) => {
    if (!name) return "Enter an attribute name.";
    if (used.has(name.toLowerCase())) return "A field with this name already exists.";
    used.add(name.toLowerCase());
  });
  function update(id: string, patch: Partial<EmployeeAttribute>) {
    setRows(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const first = errors.findIndex(Boolean);
    if (first !== -1) {
      document.getElementById(rows[first].id)?.focus();
      return;
    }
    onAdd(fields);
  }
  return (
    <Modal
      open
      width="max-w-2xl"
      title="Add custom attribute"
      description="Name each field, choose its type and decide if it’s required. When you save this employee, these fields become available for future employees."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="add-attribute">
            Add attribute
          </Button>
        </>
      }
    >
      <form id="add-attribute" className="@container grid gap-3" onSubmit={submit} noValidate>
        {rows.map(({ id, name, type, required }, index) => (
          <div
            key={id}
            className="grid min-w-0 items-start gap-3 rounded-brio-control bg-canvas p-4 @min-[28rem]:grid-cols-[minmax(0,3fr)_minmax(10rem,2fr)]"
          >
            <Field label="Attribute name" required error={submitted ? errors[index] : undefined}>
              <Input
                id={id}
                data-dialog-autofocus={index === 0 || undefined}
                required
                maxLength={64}
                value={name}
                placeholder="e.g. Start date"
                className="placeholder:text-brio-muted!"
                aria-invalid={submitted && !!errors[index]}
                onChange={(e) => update(id, { name: e.target.value })}
              />
            </Field>
            <Field label="Type" required>
              <Select
                value={type}
                onChange={(e) => update(id, { type: e.target.value as EmployeeAttribute["type"] })}
              >
                {Object.entries(attributeTypes).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="col-span-full flex items-center justify-between gap-2">
              <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 cursor-pointer accent-brio-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus"
                  checked={required}
                  onChange={(e) => update(id, { required: e.target.checked })}
                />
                Make this field required
              </label>
              {rows.length > 1 && (
                <IconButton
                  label={"Remove attribute " + (index + 1)}
                  onClick={() => setRows(rows.filter((row) => row.id !== id))}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              )}
            </div>
          </div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start shadow-none!"
          icon={<Plus className="size-4" />}
          onClick={() => {
            const row = newRow();
            setRows([...rows, row]);
            requestAnimationFrame(() => document.getElementById(row.id)?.focus());
          }}
        >
          Add another attribute
        </Button>
      </form>
    </Modal>
  );
}
