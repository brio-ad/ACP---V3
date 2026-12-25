import { useState } from "react";
import { useStore } from "../store";
import { roleTags } from "../groupsSpaces";
import { MembershipTargets } from "../components/MembershipTargets";
import { Button, Field, Input, Modal } from "../components/ui";

export function MembershipDefaultsEditor({ onClose }: { onClose: () => void }) {
  const { membershipDefaults, saveMembershipDefaults, toast } = useStore();
  const [targets, setTargets] = useState(membershipDefaults);
  const [roles, setRoles] = useState(membershipDefaults.limitedRoles.join(", "));
  const missing = !targets.groupIds.length;
  return (
    <Modal
      open
      title="Required groups and spaces"
      description="Every new employee joins these groups and spaces, regardless of department or role. Changes apply to future employees only."
      width="max-w-4xl"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={missing}
            onClick={() => {
              saveMembershipDefaults({ ...targets, limitedRoles: roleTags(roles) });
              toast("Membership settings saved");
              onClose();
            }}
          >
            Save changes
          </Button>
        </>
      }
    >
      <div className="@container space-y-5">
        <MembershipTargets
          groupIds={targets.groupIds}
          spaceIds={targets.spaceIds}
          onChange={(type, ids, include) => {
            const key = type === "group" ? "groupIds" : "spaceIds";
            setTargets((prev) => ({
              ...prev,
              [key]: include
                ? [...new Set([...prev[key], ...ids])]
                : prev[key].filter((id) => !ids.includes(id)),
            }));
          }}
        />
        {missing && (
          <p role="alert" className="text-sm text-brio-danger-ink">
            Choose at least one group for everyone.
          </p>
        )}
        <div className="border-t border-brio-subtle pt-4">
          <Field
            label="Limited roles"
            hint="Separate roles with commas. Leave blank to use department groups for all roles."
          >
            <Input
              placeholder="Intern, Trainee"
              value={roles}
              onChange={(event) => setRoles(event.target.value)}
            />
          </Field>
          <p className="mt-2 text-sm text-brio-muted">
            People in these roles skip department groups and spaces. They join the required ones
            above and any groups or spaces assigned specifically to their role.
          </p>
        </div>
      </div>
    </Modal>
  );
}
