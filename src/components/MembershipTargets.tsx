import { useState } from "react";
import { MessagesSquare, UsersRound } from "lucide-react";
import { TargetPanel } from "./TargetPanel";
import { TargetPicker } from "./TargetPicker";
import { GROUP_CATALOG, SPACE_CATALOG, type TargetType } from "../groupsSpaces";

export function MembershipTargets({
  groupIds,
  spaceIds,
  onChange,
  requiredIds,
  matchedIds,
}: {
  groupIds: string[];
  spaceIds: string[];
  onChange: (type: TargetType, ids: string[], include: boolean) => void;
  requiredIds?: string[];
  matchedIds?: string[];
}) {
  const [picker, setPicker] = useState<TargetType | null>(null);
  return (
    <div className="grid min-w-0 gap-5 @min-[44rem]:grid-cols-2 @min-[52rem]:gap-6">
      {(["group", "space"] as const).map((type) => {
        const group = type === "group";
        const catalog = group ? GROUP_CATALOG : SPACE_CATALOG;
        const ids = group ? groupIds : spaceIds;
        const Icon = group ? UsersRound : MessagesSquare;
        return (
          <div key={type} className="min-w-0">
            <TargetPanel
              type={type}
              title={group ? "Google Groups" : "Google Chat Spaces"}
              icon={<Icon className="size-4 shrink-0 text-brio-muted" aria-hidden />}
              requiredIds={requiredIds}
              targets={catalog
                .filter((target) => ids.includes(target.id))
                .sort(
                  (a, b) =>
                    Number(requiredIds?.includes(b.id) ?? false) -
                    Number(requiredIds?.includes(a.id) ?? false),
                )}
              emptyText={group ? "No groups selected." : "No spaces selected."}
              addLabel={group ? "Add groups" : "Add spaces"}
              removeLabel={(name) => "Remove " + type + " " + name}
              onAdd={() => setPicker(type)}
              onRemove={(id) => onChange(type, [id], false)}
            />
            <TargetPicker
              open={picker === type}
              onClose={() => setPicker(null)}
              type={type}
              matchedIds={matchedIds}
              catalog={catalog}
              selectedIds={ids}
              onAdd={(added) => onChange(type, added, true)}
            />
          </div>
        );
      })}
    </div>
  );
}
