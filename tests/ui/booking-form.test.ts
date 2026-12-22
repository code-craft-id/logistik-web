import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingForm } from "../../src/features/bookings/components/booking-form";

const { createBookingActionMock } = vi.hoisted(() => ({
  createBookingActionMock: vi.fn(),
}));

// The form refreshes server data (next suggested number) after saving.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("../../src/features/bookings/actions", () => ({
  createBookingAction: (...args: unknown[]) => createBookingActionMock(...args),
}));

// Customer picker searches on the server; no database in UI tests.
vi.mock("../../src/features/bookings/lookup-actions", () => ({
  searchCustomerOptionsAction: async () => ({
    ok: true,
    data: { rows: [{ id: 7, name: "PT Contoh" }], page: 1, pages: 1 },
  }),
  searchDistrictOptionsAction: async () => ({
    ok: true,
    data: { rows: [{ id: 9, name: "Ubud, Gianyar" }], page: 1, pages: 1 },
  }),
}));

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.clearAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

async function submit() {
  const form = host.querySelector<HTMLFormElement>("form");
  if (!form) throw new Error("form not found");
  await act(async () => {
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });
  // Allow async server action + React transition/state updates to settle.
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

describe("BookingForm", () => {
  it("shows an error message when createBookingAction returns ok:false", async () => {
    createBookingActionMock.mockResolvedValue({
      ok: false,
      error: "FORBIDDEN_BRANCH",
    });

    await act(async () => root.render(createElement(BookingForm)));
    await submit();

    await vi.waitFor(() => {
      expect(createBookingActionMock).toHaveBeenCalled();
      const alert = host.querySelector('[role="alert"]');
      expect(alert?.textContent).toContain(
        "Anda tidak punya akses ke cabang, customer atau marketing yang dipilih.",
      );
    });
    expect(host.querySelector("output")).toBeNull();
  });

  it("shows a success message when createBookingAction returns ok:true", async () => {
    createBookingActionMock.mockResolvedValue({ ok: true, id: 123 });

    await act(async () => root.render(createElement(BookingForm)));
    await submit();

    await vi.waitFor(() => {
      expect(createBookingActionMock).toHaveBeenCalled();
      expect(host.querySelector("output")?.textContent).toContain(
        "Booking berhasil disimpan.",
      );
    });
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it("shows the provider's fields in the provider's order (OBSERVED 2026-12-16)", async () => {
    await act(async () => root.render(createElement(BookingForm)));
    const labels = [...host.querySelectorAll("label, span.font-medium")]
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    const order = [
      "AWB No.",
      "Tanggal",
      "Pickup By",
      "Asal Pickup",
      "Asal",
      "Tujuan",
      "Customer",
      "Marketing",
      "Nama",
      "Alamat",
      "No. Telp",
      "DO / Reff",
      "Layanan",
      "DOC / PAC",
      "Via Moda",
      "Pembayaran",
      "Isi Barang",
      "Keterangan",
      "Koli",
      "Detail",
      "Volume",
      "Berat (Kg)",
      "Terberat (Kg)",
      "Penerima",
      "Alamat Penerima",
      "AWB Kembali?",
      "Harga Kg I",
      "Min KG",
      "LT (Hari)",
      "Harga/Kg",
      "Asuransi",
      "Biaya Lain",
      "Biaya Packing",
      "Biaya Pickup",
      "Total Biaya",
      "Discount(%)",
      "PPN(%)",
      "Grand Total",
    ];
    let at = -1;
    for (const name of order) {
      const next = labels.indexOf(name, at + 1);
      expect(next, name).toBeGreaterThan(at);
      at = next;
    }
    // Dropdown placeholders as on the provider page.
    const text = host.textContent ?? "";
    for (const placeholder of [
      "Select Pricing Type ...",
      "Select Kurir ...",
      "Pilih Asal ...",
      "Pilih Tujuan ...",
      "Select Marketing ...",
      "Select Services ...",
      "Select Type Delivery ...",
      "Select Moda ...",
      "Select Billing Type ...",
      "Data Penerima pernah kirim",
    ])
      expect(text).toContain(placeholder);
    expect(host.querySelector("textarea[name=senderAddress]")).not.toBeNull();
  });
});
