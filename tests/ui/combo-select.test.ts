import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import {
  ComboSelect,
  type ComboSelectProps,
} from "../../src/components/ui/combo-select";

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const render = (values: string[]) =>
  act(async () =>
    root.render(
      createElement(
        "form",
        null,
        createElement(
          ComboSelect,
          // children arrive as the extra createElement arguments below.
          { name: "newStatus" } as ComboSelectProps,
          ...values.map((v) =>
            createElement("option", { key: v, value: v }, v),
          ),
        ),
      ),
    ),
  );
const trigger = () => {
  const el = host.querySelector<HTMLButtonElement>('[role="combobox"]');
  if (!el) throw new Error("Missing combobox");
  return el;
};
const select = () => {
  const el = host.querySelector<HTMLSelectElement>("select[name=newStatus]");
  if (!el) throw new Error("Missing select");
  return el;
};
const pick = async (label: string) => {
  await act(async () => trigger().click());
  const option = [
    ...host.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((o) => o.textContent === label);
  if (!option) throw new Error(`Missing option ${label}`);
  await act(async () => option.click());
};

it("shows the first new option when the options change under it", async () => {
  // Like the AWB status form: after a status change the allowed next
  // statuses replace the old list while the select stays mounted.
  await render(["PICKED_UP", "CANCELLED"]);
  expect(trigger().textContent).toBe("PICKED_UP");

  await render(["IN_TRANSIT", "RETURNED"]);
  expect(trigger().textContent).toBe("IN_TRANSIT");
  expect(select().value).toBe("IN_TRANSIT");
});

it("drops a picked value that is no longer offered", async () => {
  await render(["PICKED_UP", "CANCELLED"]);
  await pick("CANCELLED");
  expect(select().value).toBe("CANCELLED");

  await render(["IN_TRANSIT", "RETURNED"]);
  expect(trigger().textContent).toBe("IN_TRANSIT");
  expect(select().value).toBe("IN_TRANSIT");
  expect(new FormData(select().form ?? undefined).get("newStatus")).toBe(
    "IN_TRANSIT",
  );
});

it("keeps a picked value that is still offered", async () => {
  await render(["PICKED_UP", "CANCELLED"]);
  await pick("CANCELLED");

  await render(["IN_TRANSIT", "CANCELLED"]);
  expect(trigger().textContent).toBe("CANCELLED");
  expect(select().value).toBe("CANCELLED");
});
