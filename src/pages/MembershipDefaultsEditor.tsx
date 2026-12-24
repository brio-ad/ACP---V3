import { useState } from "react";
import { useStore } from "../store";

import { MembershipTargets } from "../components/MembershipTargets";
import { Button, Modal } from "../components/ui";

export function MembershipDefaultsEditor({ onClose }: { onClose: () => void }) {
  const { membershipDefaults, saveMembershipDefaults, toast } = useStore();
  const [targets, setTargets] = useState(membershipDefaults);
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
              saveMembershipDefaults({ ...targets, limitedRoles: [] });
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
      </div>
    </Modal>
  );
}
