import { useState, type FormEvent } from "react";
import { Button, Field, Input, Modal } from "../components/ui";
import { MembershipTargets } from "../components/MembershipTargets";
import { roleTags, ruleUid, type TeamTemplate } from "../groupsSpaces";
import { useStore } from "../store";

export function TeamTemplateEditor({
  template,
  onClose,
  onSelect,
}: {
  template?: TeamTemplate;
  onClose: () => void;
  onSelect: (template?: TeamTemplate) => void;
}) {
  const { teamTemplates, saveTeamTemplate, deleteTeamTemplate, toast } = useStore();
  const [name, setName] = useState(template?.name ?? "");
  const [tags, setTags] = useState(template?.tags.join(", ") ?? "");
  const [targets, setTargets] = useState({
    groupIds: template?.groupIds ?? [],
    spaceIds: template?.spaceIds ?? [],
  });
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError("Enter a department name.");
    if (
      teamTemplates.some(
        (item) => item.id !== template?.id && item.name.toLowerCase() === name.trim().toLowerCase(),
      )
    )
      return setError("This department already has a template.");
    if (!targets.groupIds.length && !targets.spaceIds.length)
      return setError("Choose at least one group or space.");
    const saved = {
      id: template?.id ?? ruleUid("team"),
      name: name.trim(),
      tags: roleTags(tags),
      ...targets,
    };
    saveTeamTemplate(saved);
    toast(saved.name + " template saved");
    onSelect(saved);
  }
  if (deleting && template)
    return (
      <Modal
        open
        title="Delete department template?"
        onClose={() => setDeleting(false)}
        footer={
          <>
            <Button onClick={() => setDeleting(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteTeamTemplate(template.id);
                onSelect();
              }}
            >
              Delete template
            </Button>
          </>
        }
      >
        <p className="text-sm">
          Deleting {template.name} will leave existing employees and memberships unchanged.
        </p>
      </Modal>
    );
  return (
    <Modal
      open
      onClose={onClose}
      title={template ? "Edit department template" : "Create department template"}
      description="Use the department name. New employees join these groups and spaces unless their role is limited."
      width="max-w-4xl"
      footer={
        <>
          {template && (
            <Button
              variant="ghost"
              className="mr-auto text-brio-danger-ink"
              onClick={() => setDeleting(true)}
            >
              Delete template
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="team-template">
            Save template
          </Button>
        </>
      }
    >
      <form id="team-template" onSubmit={submit} className="@container space-y-5">
        <div className="grid gap-4 @min-[36rem]:grid-cols-2">
          <Field label="Template name" required>
            <Input
              value={name}
              placeholder="e.g. Inside Sales"
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
          </Field>
          <Field label="Tags" hint="Optional. Separate tags with commas to use them in rules.">
            <Input
              value={tags}
              placeholder="e.g. sales, accounts"
              onChange={(e) => setTags(e.target.value)}
            />
          </Field>
        </div>
        <MembershipTargets
          {...targets}
          onChange={(type, ids, include) => {
            const key = type === "group" ? "groupIds" : "spaceIds";
            setTargets((prev) => ({
              ...prev,
              [key]: include
                ? [...new Set([...prev[key], ...ids])]
                : prev[key].filter((id) => !ids.includes(id)),
            }));
            setError("");
          }}
        />
        {error && (
          <p role="alert" className="text-sm text-brio-danger-ink">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
