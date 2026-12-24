// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { GROUP_CATALOG, SPACE_CATALOG, seedTeamTemplates } from "../src/groupsSpaces";
import App from "../src/App";
import { buildSeed } from "../src/data";

const STORAGE_KEY = "brio-customer-portal-test-v1";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      agent: { name: "Taylor Brooks", email: "admin@brio.example" },
      completedSetupFor: "admin@brio.example",
    }),
  );
  window.history.replaceState(null, "", "#/directory");
});

afterEach(cleanup);

test("Onboarding Rules opens directly from full and collapsed navigation", () => {
  render(<App />);
  const nav = () => screen.getByRole("navigation", { name: "Main navigation" });

  const rulesLink = within(nav()).getByRole("button", { name: "Onboarding Rules" });
  expect(rulesLink.hasAttribute("aria-expanded")).toBe(false);
  expect(within(nav()).queryByRole("button", { name: /(add|onboard) employee/i })).toBeNull();
  expect(within(nav()).getByRole("button", { name: "Onboarding Rules" })).toBeTruthy();
  expect(within(nav()).getAllByRole("button")[0].getAttribute("title")).toBe("Directory");
  expect(within(nav()).getAllByRole("button")[1].getAttribute("title")).toBe("User Management");

  const search = within(nav()).getByRole("searchbox", { name: "Search navigation" });
  fireEvent.change(search, { target: { value: "membership rules" } });
  expect(within(nav()).getByRole("button", { name: "Onboarding Rules" })).toBeTruthy();
  expect(within(nav()).queryByRole("button", { name: "Onboard employee" })).toBeNull();
  fireEvent.click(within(nav()).getByRole("button", { name: "Onboarding Rules" }));
  expect(window.location.hash).toBe("#/groups-and-spaces/rules");
  expect(
    within(nav()).getByRole("button", { name: "Onboarding Rules" }).getAttribute("aria-current"),
  ).toBe("page");
  let crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(crumbs).getByText("Onboarding Rules").getAttribute("aria-current")).toBe("page");
  expect(within(crumbs).queryByRole("button", { name: "Onboarding Rules" })).toBeNull();

  fireEvent.change(search, { target: { value: "" } });

  fireEvent.click(screen.getByRole("button", { name: "Collapse navigation" }));
  fireEvent.click(within(nav()).getByRole("button", { name: "Directory" }));
  fireEvent.click(within(nav()).getByRole("button", { name: "Onboarding Rules" }));
  expect(screen.getByRole("button", { name: "Expand navigation" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Onboarding Rules" })).toBeTruthy();
});
test("department search opens details with matching rule controls", () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules");
  render(<App />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search departments" }), {
    target: { value: "Sales Team" },
  });
  const list = screen.getByRole("table", { name: "Departments" });
  expect(within(list).queryByRole("button")).toBeNull();
  fireEvent.click(within(list).getByRole("link", { name: "View department Sales" }));
  expect(screen.getByText("Create rule")).toBeTruthy();
  expect(screen.getByRole("table", { name: "Roles" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Groups" }));
  expect(
    within(screen.getByRole("table", { name: "Groups" })).getByText("Sales Team"),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Chat spaces" }));
  expect(
    within(screen.getByRole("table", { name: "Chat spaces" })).getByText("Sales General"),
  ).toBeTruthy();
  expect(screen.queryByText("Sales Leaders")).toBeNull();
});
function membership(name: string) {
  return screen.getByRole<HTMLInputElement>("checkbox", { name });
}
function startEmployee() {
  window.history.replaceState(null, "", "#/directory");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Onboard employee" }));
  const modal = within(screen.getByRole("dialog", { name: "Onboard employee" }));
  const enter = (label: RegExp, value: string) =>
    fireEvent.change(modal.getByLabelText(label), { target: { value } });
  enter(/First name/, "Rima");
  enter(/Last name/, "Park");
  return {
    enter,
    create: () => fireEvent.click(screen.getByRole("button", { name: "Add to directory" })),
  };
}
test("profile creation validates the domain, duplicates and matching inputs", () => {
  const { enter, create } = startEmployee();
  enter(/Create email/, "rima@elsewhere.example");
  create();
  expect(screen.getByText(/Use a valid @/)).toBeTruthy();
  expect(screen.getByText("Select a department.")).toBeTruthy();
  expect(screen.getByText("Select a role.")).toBeTruthy();
  enter(/Create email/, buildSeed("admin@brio.example").users.c_brio[0].email);
  create();
  expect(screen.getByText(/already in the directory/)).toBeTruthy();
});

test.each(["Security", "Reception"])(
  "Facility Management with role %s creates only matching memberships",
  async (role) => {
    const { enter, create } = startEmployee();
    expect(screen.queryByLabelText(/Team template/)).toBeNull();
    expect(screen.queryByLabelText(/^Tags/)).toBeNull();
    enter(/Create email/, "custom.security@brio.example");
    enter(/^Department/, "Facility Management");
    enter(/^Role/, role);
    const security = role === "Security";
    expect(screen.queryByLabelText<HTMLInputElement>("Facility Security")?.checked ?? false).toBe(
      security,
    );
    create();
    expect(await screen.findByText("custom.security@brio.example")).toBeTruthy();
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)!).data;
    expect(data.users.c_brio[0]).toMatchObject({
      department: "Facility Management",
      title: role,
      groupIds: security ? ["grp_facility_security"] : [],
      spaceIds: security ? ["spc_security_operations"] : [],
    });
    expect(data.logs[0].results).toHaveLength(security ? 2 : 0);
  },
);
test("create a department and adjust the preview only for this employee", async () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules");
  const view = render(<App />);
  const fill = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  click("Create department");
  fill(/Department name/, "Inside Sales");
  fill(/^Roles/, "Sales associate, Support / Accounts");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByLabelText(/Apply rule/)).toBeNull();
  fireEvent.click(membership("Sales Team"));
  click("Save department");
  click("Create rule");
  fill(/^AND role/, "Sales associate");
  fireEvent.click(membership("Sales General"));
  click("Save & Apply");
  expect(screen.getByRole("heading", { name: "Inside Sales" })).toBeTruthy();
  view.unmount();
  const { enter, create } = startEmployee();
  enter(/^Department/, "Inside Sales");
  expect(membership("Sales Team").checked).toBe(true);
  expect(membership("Sales General").checked).toBe(false);
  enter(/^Role/, "Accounts");
  expect(membership("Sales Team").checked).toBe(true);
  enter(/^Role/, "Sales associate");
  expect(membership("Sales General").checked).toBe(true);
  expect(membership("Sales Team").checked).toBe(true);
  fireEvent.click(membership("Sales Team"));
  click("Reset selection");
  expect(membership("Sales Team").checked).toBe(true);
  fireEvent.click(membership("Sales Team"));
  const search = screen.getByRole("searchbox", { name: "Search groups and chat spaces" });
  fireEvent.change(search, { target: { value: "New York" } });
  fireEvent.click(membership("New York Office (Group)"));
  enter(/^Role/, "Support");
  enter(/^Role/, "Sales associate");
  expect(membership("New York Office (Group)").checked).toBe(true);
  expect(membership("New York Office (Chat space)").checked).toBe(false);
  fireEvent.change(search, { target: { value: "" } });
  fireEvent.click(membership("Selected only"));
  expect(screen.queryByText("Sales Team")).toBeNull();
  expect(membership("Sales General").checked).toBe(true);
  create();
  expect(await screen.findByText("rima.park@brio.example")).toBeTruthy();
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
  expect(saved.data.users.c_brio[0]).toMatchObject({
    team: "Inside Sales",
    tags: [],
    groupIds: ["grp_new_york_office"],
    spaceIds: ["spc_sales_general"],
  });
  expect(saved.data.logs[0].onboarding.templateName).toBe("Inside Sales");
  expect(saved.data.logs[0].results.map((r: { name: string }) => r.name).sort()).toEqual([
    "New York Office",
    "Sales General",
  ]);
  expect(
    saved.teamTemplates.find((d: { name: string }) => d.name === "Inside Sales").groupIds,
  ).toEqual(["grp_sales_team"]);
  expect(saved.membershipRules[0].spaceIds).toEqual(["spc_sales_general"]);
}, 20000);

test("Sales memberships stay the same for interns and directors", () => {
  const { enter } = startEmployee();
  enter(/^Department/, "Sales");
  for (const role of ["Sales Director", "Intern"]) {
    enter(/^Role/, role);
    expect(membership("Sales Team").checked).toBe(true);
    expect(membership("Sales Leaders").checked).toBe(false);
  }
});
test("legacy department-wide rules become editable department defaults", () => {
  const initial = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
  const sales = seedTeamTemplates()[0];
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...initial,
      departmentMembershipsMigrated: true,
      onboardingRulesMigrated: true,
      teamTemplates: [{ ...sales, roles: ["Sales Director"], groupIds: [], spaceIds: [] }],
      membershipRules: [
        {
          id: "legacy",
          departmentId: sales.id,
          name: "Sales · All roles",
          enabled: true,
          match: "all",
          conditions: [{ id: "sales", attribute: "department", operator: "is", value: "Sales" }],
          groupIds: sales.groupIds,
          spaceIds: sales.spaceIds,
        },
      ],
    }),
  );
  const { enter } = startEmployee();
  enter(/^Department/, "Sales");
  expect(membership("Sales Team").checked).toBe(true);
  expect(membership("Sales Team").disabled).toBe(false);
  fireEvent.click(membership("Sales Team"));
  expect(membership("Sales Team").checked).toBe(false);
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).membershipRules).toEqual([]);
});

test("department changes reset the role and keep the full catalog available", () => {
  const { enter } = startEmployee();
  const dialog = within(screen.getByRole("dialog"));
  const role = dialog.getByRole<HTMLSelectElement>("combobox", { name: /^Role/ });
  expect(role.disabled).toBe(true);
  enter(/^Department/, "Engineering");
  expect(within(role).getByRole("option", { name: "DevOps Engineer" })).toBeTruthy();
  enter(/^Role/, "Engineering Manager");
  expect(membership("Engineering Leads").checked).toBe(false);
  expect(dialog.queryByRole("button", { name: "Next page" })).toBeNull();
  expect(
    within(dialog.getByRole("group", { name: "Groups" })).getAllByRole("checkbox"),
  ).toHaveLength(GROUP_CATALOG.length);
  expect(
    within(dialog.getByRole("group", { name: "Chat spaces" })).getAllByRole("checkbox"),
  ).toHaveLength(SPACE_CATALOG.length);
  enter(/^Department/, "Facility Management");
  expect(role.value).toBe("");
  expect(within(role).queryByRole("option", { name: "DevOps Engineer" })).toBeNull();
  expect(within(role).getByRole("option", { name: "Security" })).toBeTruthy();
  expect(membership("Engineering Leads").checked).toBe(false);
});

test("Directory formats imported names, preserves membership edits and confirms deletion", async () => {
  const { enter, create } = startEmployee();
  enter(/^First name/, "MOHAMMED");
  enter(/^Last name/, "ABDUS SAMAD");
  enter(/^Department/, "Sales");
  enter(/^Role/, "Sales Director");
  fireEvent.click(membership("Sales Team"));
  create();
  const name = "Mohammed Abdus Samad";
  const row = (await screen.findByText(name)).closest("tr")!;
  expect(within(row.cells[0]).queryByText("Sales")).toBeNull();
  expect(within(row.cells[2]).getByText("Sales")).toBeTruthy();
  expect(within(row).getByText("Sales Director")).toBeTruthy();
  const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
  const original = saved().data.users.c_brio[0];
  fireEvent.click(within(row).getByRole("button", { name: "Edit " + name }));
  const edit = within(screen.getByRole("dialog", { name: "Edit employee" }));
  expect(membership("Sales Team").checked).toBe(false);
  fireEvent.change(edit.getByLabelText(/Work email/), {
    target: { value: saved().data.users.c_brio[1].email },
  });
  fireEvent.click(edit.getByRole("button", { name: "Save changes" }));
  expect(edit.getByText(/already in the directory/)).toBeTruthy();
  fireEvent.change(edit.getByLabelText(/Work email/), { target: { value: "samad@brio.example" } });
  fireEvent.click(edit.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("samad@brio.example")).toBeTruthy();
  expect(saved().data.users.c_brio[0]).toMatchObject({
    id: original.id,
    email: "samad@brio.example",
    groupIds: original.groupIds,
    spaceIds: original.spaceIds,
  });
  const remove = () => fireEvent.click(screen.getByRole("button", { name: "Delete " + name }));
  remove();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText("samad@brio.example")).toBeTruthy();
  remove();
  fireEvent.click(screen.getByRole("button", { name: "Delete employee" }));
  expect(screen.queryByText("samad@brio.example")).toBeNull();
  expect(saved().data.users.c_brio.some((u: { id: string }) => u.id === original.id)).toBe(false);
  expect(saved().data.logs[0].onboarding.employeeId).toBe(original.id);
}, 20000);

test("edit and delete department memberships directly", () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules");
  render(<App />);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.click(screen.getByRole("link", { name: "View department Facility Management" }));
  click("Edit department");
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(membership("Sales Team"));
  click("Save changes");
  click("Groups");
  expect(screen.getByText(/Sales Team/)).toBeTruthy();
  click("Delete");
  click("Delete department");
  expect(screen.queryByRole("link", { name: "View department Facility Management" })).toBeNull();
});

test("pausing a rule stops automatic selections without removing the rule", () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules");
  const view = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Rules" }));
  const row = screen
    .getByRole("button", { name: "Delete rule for Facility Management · Security" })
    .closest("tr")!;
  fireEvent.click(within(row).getByRole("button", { name: /^Pause rule/ }));
  expect(within(row).getByRole("button", { name: /^Resume rule/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Create rule" }));
  const dialog = within(screen.getByRole("dialog", { name: "Create rule" }));
  const department = dialog.getByRole<HTMLSelectElement>("combobox", { name: "If department is" });
  const role = dialog.getByRole<HTMLSelectElement>("combobox", { name: "AND role is" });
  expect(role.disabled).toBe(true);
  expect(dialog.getByRole("searchbox", { name: "Search groups and chat spaces" })).toBeTruthy();
  expect(dialog.getByRole("checkbox", { name: "Security Operations" })).toBeTruthy();
  expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Save & Apply" }).disabled).toBe(
    true,
  );
  const sales = within(department).getByRole<HTMLOptionElement>("option", { name: "Sales" });
  fireEvent.change(department, { target: { value: sales.value } });
  expect(role.disabled).toBe(false);
  expect(within(role).getByRole("option", { name: "Sales Director" })).toBeTruthy();
  expect(within(role).queryByRole("option", { name: "Security" })).toBeNull();
  view.unmount();
  const { enter } = startEmployee();
  enter(/^Department/, "Facility Management");
  enter(/^Role/, "Security");
  expect(membership("Facility Security").checked).toBe(false);
  expect(membership("Security Operations").checked).toBe(false);
});
