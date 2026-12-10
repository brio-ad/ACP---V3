// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { StoreProvider } from "../src/store";
import { CustomerDetailPage } from "../src/pages/CustomerDetail";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "#/forwarding");
});
afterEach(cleanup);

function renderForwarding() {
  return render(
    <StoreProvider>
      <CustomerDetailPage id="c_brio" tab="forwarding" />
    </StoreProvider>,
  );
}

test("selects a source mailbox and recipient, validates dates, and restores the forwarding setup", () => {
  const view = renderForwarding();
  const setup = screen.getByRole("button", { name: "Set up forwarding" });
  expect(setup.hasAttribute("disabled")).toBe(true);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search directory users" }), {
    target: { value: "Emily" },
  });
  const table = screen.getByRole("table", { name: "Forwarding directory" });
  fireEvent.click(within(table).getAllByRole("checkbox")[0]);
  fireEvent.click(setup);

  const dialog = screen.getByRole("dialog");
  expect(
    (within(dialog).getByRole("textbox", { name: "Forward from" }) as HTMLInputElement).value,
  ).toContain("@");
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));
  expect(within(dialog).getByRole("alert").textContent).toContain("Choose a recipient");

  fireEvent.change(within(dialog).getByRole("searchbox", { name: /Find recipient/ }), {
    target: { value: "Michael" },
  });
  const recipient = within(dialog).getByRole("combobox", {
    name: /Forward to/,
  }) as HTMLSelectElement;
  expect(recipient.options.length).toBeGreaterThan(1);
  fireEvent.change(recipient, { target: { value: recipient.options[1].value } });
  fireEvent.change(within(dialog).getByLabelText(/Start date/), {
    target: { value: "2099-12-12" },
  });
  fireEvent.change(within(dialog).getByLabelText(/End date/), { target: { value: "2099-12-10" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));
  expect(within(dialog).getByRole("alert").textContent).toContain("end date");

  fireEvent.change(within(dialog).getByLabelText(/End date/), { target: { value: "2099-12-18" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(within(table).getByText("Scheduled")).toBeTruthy();

  view.unmount();
  renderForwarding();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search directory users" }), {
    target: { value: "Emily" },
  });
  fireEvent.click(
    within(screen.getByRole("table", { name: "Forwarding directory" })).getAllByRole("checkbox")[0],
  );
  fireEvent.click(screen.getByRole("button", { name: "Set up forwarding" }));
  expect(
    (
      within(screen.getByRole("dialog")).getByRole("combobox", {
        name: /Forward to/,
      }) as HTMLSelectElement
    ).value,
  ).toBe(recipient.options[1].value);
});
