import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("../../src/features/sales/party-actions", () => ({
  savePartyAction: vi.fn(),
  deletePartyAction: vi.fn(),
}));

const { DrsTargetFields } = await import(
  "../../src/features/shipments/components/drs-target-fields"
);
const { PartyForm } = await import(
  "../../src/features/sales/components/party-forms"
);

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

it("asks for an agent only when the DRS Status is Agent", async () => {
  await act(async () =>
    root.render(
      createElement(DrsTargetFields, {
        agents: [{ id: 7, name: "Agen Tujuh" }],
        selectClass: "",
      }),
    ),
  );
  const status = host.querySelector<HTMLSelectElement>("#drs-status");
  expect([...(status?.options ?? [])].map((o) => o.text)).toEqual([
    "Select Status ...",
    "Tujuan",
    "Agent",
  ]);
  expect(host.querySelector("[name=agentId]")).toBeNull();
  await act(async () => {
    if (!status) return;
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLSelectElement.prototype,
      "value",
    )?.set;
    setValue?.call(status, "Agent");
    status.dispatchEvent(new Event("change", { bubbles: true }));
  });
  const agent = host.querySelector<HTMLSelectElement>("[name=agentId]");
  expect(agent?.required).toBe(true);
  expect([...(agent?.options ?? [])].map((o) => o.text)).toEqual([
    "Select Agent ...",
    "Agen Tujuh",
  ]);
});

it("groups customer fields by the provider tabs and fills fixed choices", async () => {
  await act(async () =>
    root.render(
      createElement(PartyForm, {
        kind: "customer",
        doneHref: "/marketing",
        values: { podRequired: "1", status: "INACTIVE" },
        fields: [
          { key: "name", label: "Nama", type: "text", max: 150 },
          {
            key: "podRequired",
            label: "POD",
            type: "fixed",
            options: [
              { value: "0", label: "Not Required" },
              { value: "1", label: "Required" },
            ],
            defaultValue: "0",
          },
          {
            key: "status",
            label: "Status",
            type: "fixed",
            options: [
              { value: "ACTIVE", label: "ON" },
              { value: "INACTIVE", label: "OFF" },
            ],
            defaultValue: "ACTIVE",
          },
          {
            key: "taxNumber",
            label: "NPWP",
            type: "text",
            max: 30,
            section: "NPWP",
          },
          {
            key: "maxDebt",
            label: "Max Debt",
            type: "text",
            max: 20,
            section: "Data Account",
          },
        ],
      }),
    ),
  );
  expect(
    [...host.querySelectorAll("legend")].map((l) => l.textContent),
  ).toEqual(["NPWP", "Data Account"]);
  expect(
    host.querySelector<HTMLSelectElement>("[name=podRequired]")?.value,
  ).toBe("1");
  expect(host.querySelector<HTMLSelectElement>("[name=status]")?.value).toBe(
    "INACTIVE",
  );
});
