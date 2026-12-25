// @vitest-environment jsdom
import { useEffect, useRef } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import userEvent from "@testing-library/user-event";
import { Shell } from "../src/components/Shell";
import { StoreProvider, useStore } from "../src/store";

function Preview() {
  const { agent, login, previewWorkspace } = useStore();
  const loggedIn = useRef(false);
  const opened = useRef(false);
  useEffect(() => {
    if (!agent && !loggedIn.current) {
      loggedIn.current = true;
      login({ name: "Taylor Brooks", email: "admin@brio.example" });
    } else if (agent && !opened.current) {
      opened.current = true;
      previewWorkspace();
    }
  }, [agent, login, previewWorkspace]);
  return agent ? (
    <Shell>
      <div>Workspace content</div>
    </Shell>
  ) : null;
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "#/setup");
});
afterEach(cleanup);

test("profile menu shows the account, closes with Escape, and signs out", async () => {
  const user = userEvent.setup();
  render(
    <StoreProvider>
      <Preview />
    </StoreProvider>,
  );
  const trigger = await screen.findByRole("button", { name: "Profile for Taylor Brooks" });
  expect(trigger.textContent).toContain("Taylor Brooks");

  await user.click(trigger);
  const menu = screen.getByRole("menu", { name: "Account" });
  expect(menu.getAttribute("data-slot")).toBe("dropdown-menu-content");
  expect(menu.textContent).toContain("admin@brio.example");
  expect(trigger.textContent).toContain("Super Admin");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");

  fireEvent.keyDown(menu, { key: "Escape" });
  expect(screen.queryByRole("menu")).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(trigger));

  await user.keyboard("{ArrowUp}");
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Log Out" })),
  );
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(trigger));

  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const items = screen.getAllByRole("menuitem");
  expect(items.map((item) => item.getAttribute("aria-label"))).toEqual([
    "User Management",
    "Log Out",
  ]);
  expect(items[0].textContent).toContain("Manage users and access");
  await waitFor(() => expect(document.activeElement).toBe(items[0]));
  fireEvent.keyDown(items[0], { key: "ArrowDown" });
  await waitFor(() => expect(document.activeElement).toBe(items[1]));
  await user.click(items[0]);
  expect(window.location.hash).toBe("#/users");
  expect(screen.queryByRole("menu")).toBeNull();
  await user.click(trigger);
  expect(
    screen.getByRole("menuitem", { name: "User Management" }).getAttribute("aria-current"),
  ).toBe("page");
  await user.click(screen.getByRole("menuitem", { name: "Log Out" }));
  expect(window.location.hash).toBe("#/setup");
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Profile for Taylor Brooks" })).toBeNull(),
  );
});
