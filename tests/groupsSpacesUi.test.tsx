// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { GROUP_CATALOG, SPACE_CATALOG } from "../src/groupsSpaces";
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

function rulesList() {
  return screen.getByRole<HTMLTableElement>("table", { name: "Assignment Rules" }).tBodies[0];
}
test("Assignment Rules opens directly from full and collapsed navigation", () => {
  render(<App />);
  const nav = () => screen.getByRole("navigation", { name: "Main navigation" });

  const header = within(nav()).getByRole("button", { name: "Assignment Rules" });
  expect(header.hasAttribute("aria-expanded")).toBe(false);
  const search = within(nav()).getByRole("searchbox", { name: "Search navigation" });
  fireEvent.change(search, { target: { value: "rules" } });
  fireEvent.click(within(nav()).getByRole("button", { name: "Assignment Rules" }));
  expect(window.location.hash).toBe("#/groups-and-spaces/rules");
  let crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
  fireEvent.change(search, { target: { value: "" } });
  act(() => {
    window.history.replaceState(null, "", "#/groups-and-spaces/rules/rule_sales");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(
    within(nav()).getByRole("button", { name: "Assignment Rules" }).getAttribute("aria-current"),
  ).toBe("page");
  expect(screen.getByRole("heading", { name: "Edit rule" })).toBeTruthy();
  crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });

  expect(within(crumbs).getByRole("button", { name: "Assignment Rules" })).toBeTruthy();
  expect(within(crumbs).getByText("Edit rule").getAttribute("aria-current")).toBe("page");
  fireEvent.click(within(crumbs).getByRole("button", { name: "Assignment Rules" }));
  expect(window.location.hash).toBe("#/groups-and-spaces/rules");

  act(() => {
    window.history.replaceState(null, "", "#/groups-and-spaces/rules/new");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(screen.getByRole("heading", { name: "Create new rule" })).toBeTruthy();
  crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(crumbs).getByText("Create new rule").getAttribute("aria-current")).toBe("page");

  act(() => {
    window.history.replaceState(null, "", "#/groups-and-spaces/rules/missing-rule");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(screen.getByText("Rule not found")).toBeTruthy();
});

test("membership rules can be filtered, created, edited, paused, persisted and deleted", async () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules");
  const view = render(<App />);

  expect(within(rulesList()).getAllByRole("row")).toHaveLength(9);
  expect(within(rulesList()).getByText("Sales Department")).toBeTruthy();
  expect(within(rulesList()).queryByRole("button")).toBeNull();
  expect(within(rulesList()).queryByRole("switch")).toBeNull();
  expect(screen.queryByText("Department templates")).toBeNull();
  expect(screen.queryByText("Required memberships")).toBeNull();
  fireEvent.change(screen.getByRole("combobox", { name: "Filter rules by status" }), {
    target: { value: "inactive" },
  });
  expect(within(rulesList()).getAllByRole("row")).toHaveLength(1);
  expect(within(rulesList()).getByText("Design Team")).toBeTruthy();

  fireEvent.change(screen.getByRole("searchbox", { name: "Search rules" }), {
    target: { value: "contractor" },
  });
  expect(screen.getByText("No rules match your filters")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(within(rulesList()).getAllByRole("row")).toHaveLength(9);

  fireEvent.click(screen.getByRole("link", { name: "Edit Design Team" }));
  fireEvent.click(screen.getByRole("button", { name: "Activate" }));
  fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(screen.getByRole("button", { name: "Create rule" }));
  expect(window.location.hash).toBe("#/groups-and-spaces/rules/new");
  expect(screen.getByRole("heading", { name: "Create new rule" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Create rule" }));
  expect(screen.getByText("Enter a rule name.")).toBeTruthy();
  expect(screen.getByText("Fill in each condition or remove any blank ones.")).toBeTruthy();
  expect(screen.getByText("Select at least one group or space.")).toBeTruthy();

  fireEvent.change(screen.getByRole("textbox", { name: "Rule name" }), {
    target: { value: "Marketing Contractors" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Description" }), {
    target: { value: "Marketing leaders and contractors" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Value for condition 1" }), {
    target: { value: "Marketing" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Attribute for condition 2" }), {
    target: { value: "title" },
  });
  expect(
    (screen.getByRole("combobox", { name: "Value for condition 2" }) as HTMLInputElement).value,
  ).toBe("");
  fireEvent.change(screen.getByRole("combobox", { name: "Operator for condition 2" }), {
    target: { value: "contains" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Value for condition 2" }), {
    target: { value: "Manager" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Condition match" }), {
    target: { value: "any" },
  });

  expect(screen.queryByRole("dialog")).toBeNull();
  for (const [title, catalog] of [
    ["Google Groups", GROUP_CATALOG],
    ["Google Chat Spaces", SPACE_CATALOG],
  ] as const) {
    expect(within(screen.getByRole("list", { name: title })).getAllByRole("checkbox")).toHaveLength(
      catalog.length,
    );
  }
  fireEvent.change(screen.getByRole("searchbox", { name: "Search groups" }), {
    target: { value: "marketing" },
  });
  expect(screen.queryByRole("checkbox", { name: "Sales Team" })).toBeNull();
  fireEvent.click(membership("Marketing"));
  fireEvent.click(membership("Marketing Campaigns"));
  expect(
    within(screen.getByRole("list", { name: "Google Groups" })).getByText("Marketing"),
  ).toBeTruthy();
  expect(
    within(screen.getByRole("list", { name: "Google Chat Spaces" })).getByText(
      "Marketing Campaigns",
    ),
  ).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Create rule" }));
  expect(window.location.hash).toBe("#/groups-and-spaces/rules");
  const created = within(rulesList()).getByText("Marketing Contractors").closest("tr");
  expect(created).toBeTruthy();
  expect(created?.cells[1].textContent).toBe("Department is Marketing or Role contains Manager");
  expect(created?.cells[2].textContent).toBe("1 group · 1 space");
  await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).toContain("Marketing Contractors"));

  view.unmount();
  render(<App />);
  expect(within(rulesList()).getByText("Marketing Contractors")).toBeTruthy();

  fireEvent.click(screen.getByRole("link", { name: "Edit Marketing Contractors" }));
  expect(window.location.hash).toMatch(/^#\/groups-and-spaces\/rules\/rule_/);
  expect(screen.getByRole("heading", { name: "Edit rule" })).toBeTruthy();
  expect((screen.getByRole("textbox", { name: "Rule name" }) as HTMLInputElement).value).toBe(
    "Marketing Contractors",
  );
  expect(
    (screen.getByRole("combobox", { name: "Condition match" }) as HTMLSelectElement).value,
  ).toBe("any");
  fireEvent.change(screen.getByRole("textbox", { name: "Rule name" }), {
    target: { value: "Marketing Leaders" },
  });
  expect(membership("Marketing Campaigns").checked).toBe(true);
  fireEvent.click(membership("Marketing Campaigns"));
  expect(membership("Marketing Campaigns").checked).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(window.location.hash).toBe("#/groups-and-spaces/rules");
  const updated = within(rulesList()).getByText("Marketing Leaders").closest("tr");
  expect(updated).toBeTruthy();
  expect(updated?.cells[2].textContent).toBe("1 group");
  fireEvent.click(screen.getByRole("link", { name: "Edit Marketing Leaders" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  let confirm = screen.getByRole("dialog", { name: "Delete rule?" });
  fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog", { name: "Delete rule?" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Edit rule" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  confirm = screen.getByRole("dialog", { name: "Delete rule?" });
  fireEvent.click(within(confirm).getByRole("button", { name: "Delete rule" }));
  expect(within(rulesList()).queryByText("Marketing Leaders")).toBeNull();

  await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).not.toContain("Marketing Leaders"));
}, 20000);

function membership(name: string) {
  return screen.getByRole<HTMLInputElement>("checkbox", { name });
}
function startEmployee() {
  window.history.replaceState(null, "", "#/directory");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Add Employee" }));
  expect(window.location.hash).toBe("#/directory/new");
  expect(screen.queryByRole("dialog")).toBeNull();
  const enter = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  enter(/First name/, "Rima");
  enter(/Last name/, "Park");
  return {
    enter,
    create: () => fireEvent.click(screen.getByRole("button", { name: "Add to directory" })),
  };
}
test("profile creation validates the domain, duplicates and matching inputs", () => {
  const { enter, create } = startEmployee();
  enter(/^Email/, "rima@elsewhere.example");
  create();
  expect(screen.getByText(/Use a valid @/)).toBeTruthy();
  expect(screen.getByText("Select a department.")).toBeTruthy();
  expect(screen.getByText("Select a role.")).toBeTruthy();
  enter(/^Email/, buildSeed("admin@brio.example").users.c_brio[0].email);
  create();
  expect(screen.getByText(/already in the directory/)).toBeTruthy();
});

test.each(["Security", "Reception"])(
  "Facility Management with role %s creates only matching memberships",
  async (role) => {
    const { enter, create } = startEmployee();
    expect(screen.queryByLabelText(/Team template/)).toBeNull();
    expect(screen.queryByLabelText(/^Tags/)).toBeNull();
    enter(/^Email/, "custom.security@brio.example");
    enter(/^Department/, "Facility Management");
    enter(/^Role/, role);
    if (role === "Security") {
      expect(membership("Facility Security").checked).toBe(true);
      expect(membership("Security Operations").checked).toBe(true);
    } else expect(membership("Facility Security").checked).toBe(false);
    create();
    expect(await screen.findByText("custom.security@brio.example")).toBeTruthy();
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)!).data;
    expect(data.users.c_brio[0]).toMatchObject({
      department: "Facility Management",
      title: role,
      groupIds: role === "Security" ? ["grp_facility_security"] : [],
      spaceIds: role === "Security" ? ["spc_security_operations"] : [],
    });
    expect(data.logs[0].results).toHaveLength(role === "Security" ? 2 : 0);
  },
);
test("rule suggestions can be changed for an individual employee", async () => {
  const { enter, create } = startEmployee();
  enter(/^Department/, "Sales");
  enter(/^Role/, "Sales Director");
  expect(membership("Sales Team").checked).toBe(true);
  expect(membership("Sales Leaders").checked).toBe(true);
  fireEvent.click(membership("Sales Team"));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search groups" }), {
    target: { value: "All Company" },
  });
  expect(membership("All Company").checked).toBe(false);
  fireEvent.click(membership("All Company"));
  create();
  expect(await screen.findByText("rima.park@brio.example")).toBeTruthy();
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
  expect(saved.data.users.c_brio[0].groupIds).toContain("grp_all_company");
  expect(saved.data.users.c_brio[0].groupIds).not.toContain("grp_sales_team");
});
test("deactivation prevents the old Sales template from restoring the assignment", () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules/rule_sales");
  const view = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
  view.unmount();
  const { enter } = startEmployee();
  enter(/^Department/, "Sales");
  enter(/^Role/, "Sales Director");
  expect(membership("Sales Team").checked).toBe(false);
  expect(membership("Sales Leaders").checked).toBe(true);
});
test("both catalogs show all memberships and department changes reset suggestions", () => {
  const { enter } = startEmployee();
  const employeePage = within(screen.getByRole("main"));
  const role = employeePage.getByRole<HTMLSelectElement>("combobox", { name: /^Role/ });
  expect(role.disabled).toBe(true);
  enter(/^Department/, "Engineering");
  expect(within(role).getByRole("option", { name: "DevOps Engineer" })).toBeTruthy();
  enter(/^Role/, "Engineering Manager");
  expect(membership("Engineering Leads").checked).toBe(true);
  expect(employeePage.queryByRole("button", { name: "Next page" })).toBeNull();
  for (const [name, catalog] of [
    ["Google Groups", GROUP_CATALOG],
    ["Google Chat Spaces", SPACE_CATALOG],
  ] as const) {
    const list = within(employeePage.getByRole("list", { name }));
    expect(list.getAllByRole("checkbox")).toHaveLength(catalog.length);
  }
  enter(/^Department/, "Facility Management");
  expect(role.value).toBe("");
  expect(within(role).queryByRole("option", { name: "DevOps Engineer" })).toBeNull();
  expect(within(role).getByRole("option", { name: "Security" })).toBeTruthy();
  expect(membership("Engineering Leads").checked).toBe(false);
});

test("Create new rule allows twelve conditions and uses breadcrumb navigation", () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules/new");
  render(<App />);
  expect(screen.queryByRole("button", { name: /Back to group settings/i })).toBeNull();
  const add = screen.getByRole<HTMLButtonElement>("button", { name: "Add condition" });
  for (let i = 1; i < 12; i++) fireEvent.click(add);
  expect(add.disabled).toBe(true);
  expect(screen.getByText("12 of 12 conditions")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove condition 12" }));
  expect(add.disabled).toBe(false);
});

test("custom fields persist across employee pages without copying values", async () => {
  const { enter, create } = startEmployee();
  const open = () => fireEvent.click(screen.getByRole("button", { name: "Add custom attribute" }));
  open();
  const modal = within(screen.getByRole("dialog", { name: "Add custom attribute" }));
  const name = (value: string) =>
    fireEvent.change(modal.getByLabelText(/^Attribute name/), { target: { value } });
  const add = () => fireEvent.click(modal.getByRole("button", { name: "Add attribute" }));
  name("  ROLE ");
  add();
  expect(modal.getByText(/already exists/)).toBeTruthy();
  name("Cost center");
  add();
  fireEvent.change(screen.getByLabelText("Cost center"), { target: { value: "0042" } });
  expect(screen.getByLabelText<HTMLInputElement>("Cost center").value).toBe("0042");
  open();
  const second = within(screen.getByRole("dialog"));
  fireEvent.change(second.getByLabelText(/^Attribute name/), { target: { value: "cost  CENTER" } });
  fireEvent.click(second.getByRole("button", { name: "Add attribute" }));
  expect(second.getByText(/already exists/)).toBeTruthy();
  fireEvent.click(second.getByRole("button", { name: "Cancel" }));
  enter(/^Department/, "Sales");
  enter(/^Role/, "Sales Director");
  create();
  expect(await screen.findByText("rima.park@brio.example")).toBeTruthy();
  expect(
    JSON.parse(localStorage.getItem(STORAGE_KEY)!).data.users.c_brio[0].customAttributes,
  ).toEqual([{ name: "Cost center", value: "0042" }]);
  cleanup();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Add Employee" }));
  expect(screen.getByLabelText<HTMLInputElement>("Cost center").value).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(window.location.hash).toBe("#/directory");
});

test("typed attributes render together, enforce required fields and retain their types", async () => {
  const { enter, create } = startEmployee();
  enter(/^Department/, "Sales");
  enter(/^Role/, "Sales Director");
  fireEvent.click(screen.getByRole("button", { name: "Add custom attribute" }));
  const dialog = within(screen.getByRole("dialog"));
  const types = ["date", "number", "multiline", "email", "tel", "url", "time"];
  types.forEach((type, index) => {
    if (index) fireEvent.click(dialog.getByRole("button", { name: "Add another attribute" }));
    fireEvent.change(dialog.getAllByLabelText(/^Attribute name/)[index], {
      target: { value: "Field " + type },
    });
    fireEvent.change(dialog.getAllByLabelText(/^Type/)[index], { target: { value: type } });
  });
  fireEvent.click(dialog.getAllByLabelText("Make this field required")[0]);
  fireEvent.click(dialog.getByRole("button", { name: "Add attribute" }));
  const checkTypes = () =>
    types.forEach((type) => {
      const control = screen.getByLabelText<HTMLInputElement>(new RegExp("^Field " + type));
      expect(control.type).toBe(type === "multiline" ? "textarea" : type);
    });
  checkTypes();
  create();
  expect(screen.getByText("This field is required.")).toBeTruthy();
  expect(document.activeElement?.getAttribute("type")).toBe("date");
  enter(/^Field date/, "2026-11-30");
  enter(/^Field number/, "4.5");
  enter(/^Field multiline/, "First\nSecond");
  enter(/^Field email/, "invalid");
  create();
  expect(screen.getByLabelText(/^Field email/).getAttribute("aria-invalid")).toBe("true");
  enter(/^Field email/, "other@example.org");
  create();
  expect(await screen.findByText("rima.park@brio.example")).toBeTruthy();
  cleanup();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Add Employee" }));
  checkTypes();
  const date = screen.getByLabelText<HTMLInputElement>(/^Field date/);
  expect(date.required).toBe(true);
  expect(date.value).toBe("");
});

test("rule values offer relevant choices, keyboard selection and multiple tags", () => {
  window.history.replaceState(null, "", "#/groups-and-spaces/rules/new");
  render(<App />);
  const value = (n: number) =>
    screen.getByRole<HTMLInputElement>("combobox", { name: "Value for condition " + n });
  const detail = (key: string) =>
    fireEvent.change(screen.getByRole("combobox", { name: "Attribute for condition 2" }), {
      target: { value: key },
    });
  fireEvent.click(value(1));
  fireEvent.click(screen.getByRole("option", { name: "Facility Management" }));
  expect(value(1).value).toBe("Facility Management");
  fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
  detail("title");
  fireEvent.click(value(2));
  expect(screen.queryByRole("option", { name: "Sales Director" })).toBeNull();
  expect(screen.getByRole("option", { name: "Security" })).toBeTruthy();
  fireEvent.change(value(2), { target: { value: "Sec" } });
  fireEvent.keyDown(value(2), { key: "ArrowDown" });
  fireEvent.keyDown(value(2), { key: "Enter" });
  expect(value(2).value).toBe("Security");
  for (const [key, option] of [
    ["location", "New York, NY"],
    ["employmentType", "Full-time"],
    ["team", "XYZ"],
    ["tags", "Platform"],
  ]) {
    detail(key);
    expect(value(2).value).toBe("");
    fireEvent.click(value(2));
    fireEvent.click(screen.getByRole("option", { name: option }));
    expect(value(2).value).toBe(option);
  }
  fireEvent.click(value(2));
  fireEvent.click(screen.getByRole("option", { name: "Mobile" }));
  expect(value(2).value).toBe("Platform, Mobile");
});

test("directory filters omit missing and whitespace-only department names", () => {
  const data = buildSeed("admin@brio.example");
  data.users.c_brio[0].department = "";
  data.users.c_brio[1].department = "   ";
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...JSON.parse(localStorage.getItem(STORAGE_KEY)!), data }),
  );
  render(<App />);
  const filter = screen.getByRole<HTMLSelectElement>("combobox", { name: "Department" });
  expect(
    Array.from(filter.options)
      .filter((option) => !option.value.trim())
      .map((option) => option.text),
  ).toEqual(["All departments"]);
});
