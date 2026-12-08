// @vitest-environment jsdom
import { useEffect, useRef } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { StoreProvider, useStore } from "../src/store";
import { CustomerDetailPage } from "../src/pages/CustomerDetail";
import { UserManagementPage } from "../src/pages/UserManagement";
import { Shell } from "../src/components/Shell";

let activeEmails: string[] = [];

function Preview() {
  const { agent, data, route, login, previewWorkspace } = useStore();
  const opened = useRef(false);
  activeEmails = (data.users.c_brio ?? [])
    .filter((user) => user.status === "active" && user.email !== "admin@brio.co.in")
    .map((user) => user.email);
  useEffect(() => {
    if (!agent) login({ name: "Workspace admin (demo)", email: "admin@brio.co.in" });
    else if (!opened.current) {
      opened.current = true;
      previewWorkspace();
    }
  }, [agent, login, previewWorkspace]);
  if (!agent) return null;
  return (
    <Shell>
      {route.name === "users" ? (
        <UserManagementPage />
      ) : route.name === "customer" ? (
        <CustomerDetailPage id={route.id} tab={route.tab} />
      ) : null}
    </Shell>
  );
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "#/setup");
});
afterEach(cleanup);

test("Workspace directory and User Management grant, edit, and remove ACP access", async () => {
  render(
    <StoreProvider>
      <Preview />
    </StoreProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Directory" }));
  expect(window.location.hash).toBe("#/directory");
  expect(screen.getByRole("table", { name: "Workspace directory" })).toBeTruthy();
  expect(
    within(screen.getByRole("table", { name: "Workspace directory" })).getAllByRole("row").length,
  ).toBeGreaterThan(2);

  fireEvent.click(screen.getByRole("button", { name: "User Management" }));
  expect(screen.getByText(/1 of \d+ directory users have access/)).toBeTruthy();
  expect(
    within(screen.getByRole("table", { name: "Users with ACP access" })).getAllByRole("row"),
  ).toHaveLength(2);

  fireEvent.click(screen.getByRole("button", { name: "Upload CSV" }));
  const dialog = screen.getByRole("dialog", { name: "Grant access from CSV" });
  const csv =
    "email\n" +
    activeEmails[0] +
    "\n" +
    activeEmails[1] +
    "\nadmin@brio.co.in\nmissing@example.com\n" +
    activeEmails[0] +
    "\ninvalid";
  const file = new File([csv], "access.csv", { type: "text/csv" });
  Object.defineProperty(file, "text", { value: async () => csv });
  await act(async () => {
    fireEvent.change(within(dialog).getByLabelText("CSV file"), { target: { files: [file] } });
  });
  expect(within(dialog).getByText(/2 ready to grant access/)).toBeTruthy();
  expect(within(dialog).getByText(/1 already granted or inactive/)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Grant 2 users" }));
  await waitFor(() =>
    expect(screen.getByText(/3 of \d+ directory users have access/)).toBeTruthy(),
  );
  expect(
    within(screen.getByRole("table", { name: "Users with ACP access" })).getAllByRole("row"),
  ).toHaveLength(4);

  fireEvent.click(screen.getByRole("button", { name: "Add user" }));
  const addDialog = screen.getByRole("dialog", { name: "Add ACP user" });
  fireEvent.change(within(addDialog).getByRole("combobox", { name: /Directory user/ }), {
    target: { value: activeEmails[2] },
  });
  fireEvent.click(within(addDialog).getByRole("option", { name: new RegExp(activeEmails[2]) }));
  fireEvent.click(within(addDialog).getByRole("button", { name: "Grant access" }));
  await waitFor(() =>
    expect(screen.getByText(/4 of \d+ directory users have access/)).toBeTruthy(),
  );

  const accessTable = screen.getByRole("table", { name: "Users with ACP access" });
  const ownerRow = within(accessTable).getByText("admin@brio.co.in").closest("tr")!;
  expect(within(ownerRow).getByRole("button", { name: /Edit access for/ })).toHaveProperty(
    "disabled",
    true,
  );
  expect(within(ownerRow).getByRole("button", { name: /Remove access for/ })).toHaveProperty(
    "disabled",
    true,
  );

  const editRow = within(accessTable).getByText(activeEmails[2]).closest("tr")!;
  fireEvent.click(within(editRow).getByRole("button", { name: /Edit access for/ }));
  const editDialog = screen.getByRole("dialog", { name: "Edit ACP access" });
  fireEvent.change(within(editDialog).getByLabelText("ACP role"), {
    target: { value: "super-admin" },
  });
  fireEvent.click(within(editDialog).getByRole("button", { name: "Save role" }));
  await waitFor(() => expect(within(editRow).getByText("Super Admin")).toBeTruthy());

  const removeRow = within(accessTable).getByText(activeEmails[0]).closest("tr")!;
  fireEvent.click(within(removeRow).getByRole("button", { name: /Remove access for/ }));
  const removeDialog = screen.getByRole("dialog", { name: "Remove ACP access?" });
  fireEvent.click(within(removeDialog).getByRole("button", { name: "Remove access" }));
  await waitFor(() =>
    expect(screen.getByText(/3 of \d+ directory users have access/)).toBeTruthy(),
  );
  expect(within(accessTable).queryByText(activeEmails[0])).toBeNull();
});
