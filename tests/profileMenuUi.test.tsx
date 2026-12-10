// @vitest-environment jsdom
import { useEffect, useRef } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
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
  render(
    <StoreProvider>
      <Preview />
    </StoreProvider>,
  );
  const trigger = await screen.findByRole("button", { name: "Profile for Taylor Brooks" });

  fireEvent.click(trigger);
  const menu = screen.getByRole("menu", { name: "Account" });
  expect(menu.textContent).toContain("admin@brio.example");
  expect(menu.textContent).toContain("Super Admin");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");

  fireEvent.keyDown(menu, { key: "Escape" });
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(trigger);

  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Profile for Taylor Brooks" })).toBeNull(),
  );
});
