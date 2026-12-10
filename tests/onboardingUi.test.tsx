// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import App from "../src/App";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "#/delegates");
});
afterEach(cleanup);

test("first sign-in stays in setup until the demo workspace is ready", async () => {
  const view = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Use local demo access" }));
  fireEvent.change(screen.getByPlaceholderText("admin@brio.example"), {
    target: { value: "admin@brio.example" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "demo1234" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enter demo Workspace" }));

  const welcome = await screen.findByRole("dialog", { name: "Welcome to Brio ACP" });
  expect(window.location.hash).toBe("#/setup");
  expect(screen.queryByRole("navigation", { name: "Main navigation" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Open navigation" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Start setup" }));
  expect(welcome.isConnected).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Preview demo Workspace" }));

  expect(window.location.hash).toBe("#/directory");
  expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeTruthy();
  expect(screen.getByText(/Your demo workspace is ready/)).toBeTruthy();

  view.unmount();
  render(<App />);
  expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Welcome to Brio ACP" })).toBeNull();
});
