import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CustomerPicker } from "../../src/features/bookings/components/customer-picker";

const { searchMock } = vi.hoisted(() => ({ searchMock: vi.fn() }));
vi.mock("../../src/features/bookings/lookup-actions", () => ({
  searchCustomerOptionsAction: (...args: unknown[]) => searchMock(...args),
}));

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.clearAllMocks();
  searchMock.mockResolvedValue({
    ok: true,
    data: {
      rows: [
        { id: 7, name: "PT Contoh Satu" },
        { id: 9, name: "PT Contoh Dua" },
      ],
      page: 1,
      pages: 3,
    },
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("CustomerPicker", () => {
  it("loads customers from the server only when opened and submits the id", async () => {
    await act(async () => root.render(createElement(CustomerPicker)));
    expect(searchMock).not.toHaveBeenCalled();
    const input = host.querySelector<HTMLInputElement>("#customerId");
    if (!input) throw new Error("input not found");
    await act(async () => {
      input.click();
    });
    await act(async () => {});
    expect(searchMock).toHaveBeenCalledWith("", 1);
    const option = [
      ...host.querySelectorAll<HTMLButtonElement>("[role=option]"),
    ].find((b) => b.textContent?.includes("PT Contoh Dua"));
    if (!option) throw new Error("option not found");
    await act(async () => option.click());
    expect(
      host.querySelector<HTMLInputElement>(
        'input[type=hidden][name="customerId"]',
      )?.value,
    ).toBe("9");
  });
});
