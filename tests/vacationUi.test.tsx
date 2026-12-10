// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { StoreProvider } from "../src/store";
import { CustomerDetailPage } from "../src/pages/CustomerDetail";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "#/vacation");
});
afterEach(cleanup);

function renderVacation() {
  return render(
    <StoreProvider>
      <CustomerDetailPage id="c_brio" tab="vacation" />
    </StoreProvider>,
  );
}

test("finds one employee, validates the dates, and reopens a saved vacation setup", () => {
  const view = renderVacation();
  const setup = screen.getByRole("button", { name: "Set up vacation" });
  expect(setup.hasAttribute("disabled")).toBe(true);

  const search = screen.getByRole("searchbox", { name: "Search directory users" });
  fireEvent.change(search, { target: { value: "Emily" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Filter by initial" }), {
    target: { value: "B" },
  });
  expect(screen.queryByRole("table", { name: "Vacation directory" })).toBeNull();
  fireEvent.change(screen.getByRole("combobox", { name: "Filter by initial" }), {
    target: { value: "E" },
  });
  const table = screen.getByRole("table", { name: "Vacation directory" });
  const checkbox = within(table).getAllByRole("checkbox", { name: /Select Emily/ })[0];
  fireEvent.click(checkbox);
  expect(checkbox.getAttribute("aria-checked")).toBe("true");
  expect(setup.hasAttribute("disabled")).toBe(false);

  fireEvent.click(setup);
  const dialog = screen.getByRole("dialog");
  expect(dialog.querySelector(".brio-dialog-body")?.getAttribute("data-compact")).toBe("true");
  expect(within(dialog).queryByText("Applies to")).toBeNull();
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));
  expect(within(dialog).getByRole("alert").textContent).toContain("Complete the message");

  fireEvent.change(within(dialog).getByRole("textbox", { name: /Custom message/ }), {
    target: { value: "I am away. Please follow up next week." },
  });
  fireEvent.change(within(dialog).getByLabelText(/From/), { target: { value: "2099-12-12" } });
  fireEvent.change(within(dialog).getByLabelText(/To/), { target: { value: "2099-12-10" } });
  fireEvent.change(within(dialog).getByRole("combobox", { name: /Save received mail to/ }), {
    target: { value: "Vacation mail" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));
  expect(within(dialog).getByRole("alert").textContent).toContain("end date");

  fireEvent.change(within(dialog).getByLabelText(/To/), { target: { value: "2099-12-18" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(within(table).getByText("Scheduled")).toBeTruthy();

  view.unmount();
  renderVacation();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search directory users" }), {
    target: { value: "Emily" },
  });
  fireEvent.click(
    within(screen.getByRole("table", { name: "Vacation directory" })).getAllByRole("checkbox", {
      name: /Select Emily/,
    })[0],
  );
  fireEvent.click(screen.getByRole("button", { name: "Set up vacation" }));
  expect(
    (
      within(screen.getByRole("dialog")).getByRole("textbox", {
        name: /Custom message/,
      }) as HTMLTextAreaElement
    ).value,
  ).toBe("I am away. Please follow up next week.");
});

test("applies one vacation setup to selected employees or the entire directory", () => {
  renderVacation();
  const table = screen.getByRole("table", { name: "Vacation directory" });
  const rows = within(table).getAllByRole("checkbox").slice(1, 3);
  fireEvent.click(rows[0]);
  fireEvent.click(rows[1]);
  const partial = screen.getByText(/2 of \d+ selected/).textContent;
  const total = Number(partial?.match(/2 of (\d+) selected/)?.[1]);
  expect(total).toBeGreaterThan(2);

  expect(screen.queryByRole("button", { name: "Select entire directory" })).toBeNull();
  const selectAll = within(table).getByRole("checkbox", { name: "Select entire directory" });
  expect(selectAll.parentElement?.getAttribute("title")).toBe(
    "Check this box to select the entire directory.",
  );
  fireEvent.click(selectAll);
  expect(screen.getByText("Entire directory selected")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Set up vacation" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText("Entire directory selected")).toBeTruthy();
  fireEvent.change(within(dialog).getByRole("textbox", { name: /Custom message/ }), {
    target: { value: "I am away." },
  });
  fireEvent.change(within(dialog).getByLabelText(/From/), { target: { value: "2099-12-12" } });
  fireEvent.change(within(dialog).getByLabelText(/To/), { target: { value: "2099-12-18" } });
  fireEvent.change(within(dialog).getByRole("combobox", { name: /Save received mail to/ }), {
    target: { value: "Vacation mail" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save setup" }));

  const stored = JSON.parse(localStorage.getItem("brio-customer-portal-test-v1") ?? "{}");
  expect(stored.vacationPlans).toHaveLength(total);
  expect(
    stored.vacationPlans.every((plan: { message: string }) => plan.message === "I am away."),
  ).toBe(true);
});
