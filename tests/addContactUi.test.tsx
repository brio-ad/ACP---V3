// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { useEffect } from "react";
import { StoreProvider, useStore } from "../src/store";
import { CustomerDetailPage } from "../src/pages/CustomerDetail";
import { Shell } from "../src/components/Shell";

function Workspace() {
  const { route, navigate } = useStore();
  useEffect(() => {
    navigate({ name: "customer", id: "c_brio" });
  }, [navigate]);
  return route.name === "customer" ? (
    <Shell>
      <CustomerDetailPage id={route.id} tab={route.tab} />
    </Shell>
  ) : null;
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    "brio-customer-portal-test-v1",
    JSON.stringify({
      agent: { name: "Taylor Brooks", email: "admin@brio.example" },
      completedSetupFor: "admin@brio.example",
    }),
  );
  window.history.replaceState(null, "", "#/");
});
afterEach(cleanup);

test("standalone module navigation filters destinations and restores legacy links", async () => {
  window.history.replaceState(null, "", "#/workspace/delegates");
  function RoutedWorkspace() {
    const { route } = useStore();
    return route.name === "customer" ? (
      <Shell>
        <CustomerDetailPage id={route.id} tab={route.tab} />
      </Shell>
    ) : null;
  }
  render(
    <StoreProvider>
      <RoutedWorkspace />
    </StoreProvider>,
  );
  expect(screen.getByRole("button", { name: "Delegates" }).getAttribute("aria-current")).toBe(
    "page",
  );
  expect(screen.queryByRole("button", { name: "My Workspace" })).toBeNull();
  expect(
    within(screen.getByRole("navigation", { name: "Breadcrumb" })).queryByText("My Workspace"),
  ).toBeNull();
  expect(screen.queryByRole("button", { name: "Overview" })).toBeNull();
  for (const label of [
    "Directory",
    "Signatures",
    "Delegates",
    "Forwarding",
    "Vacation",
    "Domains",
    "Email Recall",
    "Shared Contacts",
    "History",
  ]) {
    const button = screen.getByRole("button", { name: label });
    expect(button.className).toContain("gap-3");
    expect(button.querySelector("svg")).toBeTruthy();
  }
  const navButtons = within(
    screen.getByRole("navigation", { name: "Main navigation" }),
  ).getAllByRole("button");
  expect(navButtons[0].getAttribute("title")).toBe("Directory");
  expect(navButtons[1].getAttribute("title")).toBe("Assignment Rules");
  expect(screen.queryByRole("button", { name: "User Management" })).toBeNull();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search navigation" }), {
    target: { value: "history" },
  });
  expect(screen.getByRole("button", { name: "History" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Delegates" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "History" }));
  expect(window.location.hash).toBe("#/history");
  act(() => {
    window.history.replaceState(null, "", "#/signatures");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  fireEvent.change(screen.getByRole("searchbox", { name: "Search navigation" }), {
    target: { value: "" },
  });
  expect(screen.getByRole("button", { name: "Signatures" }).getAttribute("aria-current")).toBe(
    "page",
  );
  act(() => {
    window.history.replaceState(null, "", "#/workspace/overview");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(screen.getByRole("button", { name: "Directory" }).getAttribute("aria-current")).toBe(
    "page",
  );
  fireEvent.click(screen.getByRole("button", { name: "Collapse navigation" }));
  expect(screen.getByRole("button", { name: "Expand navigation" })).toBeTruthy();
});

test("Shared Contacts is standalone and saves searchable external contacts", async () => {
  const view = render(
    <StoreProvider>
      <Workspace />
    </StoreProvider>,
  );
  await screen.findByRole("button", { name: "Directory" });
  expect(window.location.hash).toBe("#/directory");
  fireEvent.click(await screen.findByRole("button", { name: "Shared Contacts" }));
  expect(window.location.hash).toBe("#/shared-contacts");
  expect(screen.getByRole("button", { name: "Shared Contacts" }).getAttribute("aria-current")).toBe(
    "page",
  );
  expect(screen.queryByText("GWS licences")).toBeNull();
  expect(screen.getByRole("heading", { name: "Shared Contacts", level: 2 })).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Add shared contact" })[0]);
  const dialog = screen.getByRole("dialog", { name: "Add shared contact" });
  fireEvent.change(within(dialog).getByRole("textbox", { name: /Name/ }), {
    target: { value: "Avery Client" },
  });
  fireEvent.change(within(dialog).getByRole("textbox", { name: /Work email/ }), {
    target: { value: "avery@brio.example" },
  });
  fireEvent.change(within(dialog).getByRole("textbox", { name: /Mobile number/ }), {
    target: { value: "+1 (202) 555-0190" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Add shared contact" }));
  expect(await within(dialog).findByRole("alert")).toHaveProperty(
    "textContent",
    expect.stringContaining("workspace directory"),
  );
  fireEvent.change(within(dialog).getByRole("textbox", { name: /Work email/ }), {
    target: { value: "avery@client.example" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Add shared contact" }));
  const table = await screen.findByRole("table", { name: "Shared contacts" });
  expect(within(table).getByText("Avery Client")).toBeTruthy();
  expect(within(table).getByText("+1 (202) 555-0190")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add shared contact" }));
  const phoneOnly = screen.getByRole("dialog", { name: "Add shared contact" });
  fireEvent.change(within(phoneOnly).getByRole("textbox", { name: /Name/ }), {
    target: { value: "Morgan POC" },
  });
  fireEvent.change(within(phoneOnly).getByRole("textbox", { name: /Mobile number/ }), {
    target: { value: "+1 (202) 555-0191" },
  });
  fireEvent.click(within(phoneOnly).getByRole("button", { name: "Add shared contact" }));
  expect(await screen.findByText("Morgan POC")).toBeTruthy();
  await waitFor(() =>
    expect(localStorage.getItem("brio-customer-portal-test-v1")).toContain("avery@client.example"),
  );
  fireEvent.change(screen.getByRole("searchbox", { name: "Search shared contacts" }), {
    target: { value: "missing" },
  });
  expect(screen.getByText("No matching contacts")).toBeTruthy();
  view.unmount();
  render(
    <StoreProvider>
      <Workspace />
    </StoreProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Shared Contacts" }));
  expect(await screen.findByText("Avery Client")).toBeTruthy();
});
