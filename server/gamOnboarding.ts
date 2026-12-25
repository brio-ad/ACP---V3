import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  roleTags,
  membershipSources,
  type MembershipDefaults,
  type EmployeeProfile,
  type MembershipRule,
  type TeamTemplate,
} from "../src/groupsSpaces";

const execute = promisify(execFile);
type RunGam = (args: string[]) => Promise<void>;

// The authenticated host supplies a tenant-specific executable and GAM configuration.
// Never expose this runner or accept executable paths, rules, or catalogs from the browser.
export function gamRunner(executable: string): RunGam {
  return async (args) => {
    try {
      await execute(executable, args, { shell: false, windowsHide: true, timeout: 60000 });
    } catch {
      // GAM output can contain account details. Do not log it or propagate it to the client.
      throw new Error("GAM did not confirm this operation.");
    }
  };
}

interface Workspace {
  domain: string;
  admin: string;
  rules: MembershipRule[];
  defaults?: MembershipDefaults;
  // Resolve the template and authorize employee-specific changes on the host.
  selectedTemplate?: TeamTemplate;
  approvedChanges?: { type: "group" | "space"; id: string; include: boolean }[];
  groupEmails: ReadonlyMap<string, string>;
  spaceNames: ReadonlyMap<string, string>;
  run: RunGam;
}

// Call only after verifying the caller's provisioning permission and validating the profile.
export async function provisionEmployee(profile: EmployeeProfile, workspace: Workspace) {
  const { domain, admin, groupEmails, spaceNames, run } = workspace;
  const template = workspace.selectedTemplate;
  if (template && template.name !== profile.team) throw new Error("Template team mismatch.");
  const email = profile.email.trim().toLowerCase();
  const inDomain = (value: string) =>
    /^[a-z0-9][a-z0-9._+-]*@[a-z0-9.-]+$/i.test(value) &&
    value.split("@")[1].toLowerCase() === domain.toLowerCase();
  if (
    !inDomain(email) ||
    !inDomain(admin) ||
    !profile.firstName.trim() ||
    !profile.lastName.trim() ||
    (!template &&
      !roleTags(profile.tags ?? "").length &&
      !((profile.department.trim() || profile.team?.trim()) && profile.title.trim()))
  )
    throw new Error("Invalid Workspace profile.");
  const { matchedRules: rules, sources } = membershipSources(
    profile,
    workspace.rules,
    template,
    workspace.defaults,
  );
  const groups = new Set(sources.flatMap((rule) => rule.groupIds));
  const spaces = new Set(sources.flatMap((rule) => rule.spaceIds));
  for (const change of workspace.approvedChanges ?? []) {
    const selected = change.type === "group" ? groups : spaces;
    if (change.include) selected.add(change.id);
    else if (
      !(
        change.type === "group" ? workspace.defaults?.groupIds : workspace.defaults?.spaceIds
      )?.includes(change.id)
    )
      selected.delete(change.id);
  }
  const targets: { type: "group" | "space"; id: string; args: string[] }[] = [];
  for (const id of groups) {
    const address = groupEmails.get(id);
    if (!address || !inDomain(address)) throw new Error("Unverified group.");
    targets.push({ type: "group", id, args: ["update", "group", address, "add", "member", email] });
  }
  for (const id of spaces) {
    const space = spaceNames.get(id);
    if (!space || !/^spaces\/[a-zA-Z0-9_-]+$/.test(space))
      throw new Error("Unverified Chat space.");
    targets.push({
      type: "space",
      id,
      args: ["user", admin, "create", "chatmember", "asadmin", space, "user", email],
    });
  }
  // A duplicate, timeout or failed create must never grant access to an existing account.
  await run([
    "create",
    "user",
    email,
    "firstname",
    profile.firstName.trim(),
    "lastname",
    profile.lastName.trim(),
    "password",
    "random",
    "changepassword",
    "on",
  ]);
  const memberships = [];
  for (const { type, id, args } of targets) {
    try {
      await run(args);
      memberships.push({ type, id, confirmed: true });
    } catch {
      memberships.push({ type, id, confirmed: false });
    }
  }
  return { email, matchedRuleIds: rules.map((rule) => rule.id), memberships };
}
