"use client";

import Link from "next/link";
import { useState } from "react";
import { businessDateString } from "@/lib/date/business-date";

const field =
  "min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base md:text-sm";

/**
 * Kelola Booking search bar as in the provider (OBSERVED 2026-12-16):
 * "Select Searching" picks Booking No. (one text box) or Periode Date (two
 * dates), then Search, Refresh and Tambah Booking.
 */
export function BookingSearch({
  by: startBy,
  q,
  from,
  to,
  canCreate,
}: {
  by: string;
  q: string;
  from: string;
  to: string;
  canCreate: boolean;
}) {
  const [by, setBy] = useState(startBy);
  const today = businessDateString();
  return (
    <form action="/bookings" className="space-y-2">
      <p className="text-sm">Searching Periode Date</p>
      <div className="flex flex-wrap items-center gap-3">
        <select
          name="by"
          aria-label="Select Searching"
          value={by}
          onChange={(e) => setBy(e.target.value)}
          className={`${field} sm:w-52`}
        >
          <option value="">Select Searching</option>
          <option value="booking">Booking No.</option>
          <option value="date">Periode Date</option>
        </select>
        {by === "booking" && (
          <input
            name="q"
            defaultValue={q}
            aria-label="Booking No."
            placeholder="Booking No."
            maxLength={60}
            className={`${field} sm:w-64`}
          />
        )}
        {by === "date" && (
          <>
            <input
              type="date"
              name="from"
              aria-label="Dari tanggal"
              defaultValue={from || today}
              className={`${field} sm:w-48`}
            />
            <input
              type="date"
              name="to"
              aria-label="Sampai tanggal"
              defaultValue={to || today}
              className={`${field} sm:w-48`}
            />
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="min-h-11 rounded-md bg-green-600 px-4 text-sm text-white"
          >
            Search
          </button>
          <Link
            href="/bookings"
            className="inline-flex min-h-11 items-center rounded-md bg-red-500 px-4 text-sm text-white"
          >
            Refresh
          </Link>
          {canCreate && (
            <Link
              href="/bookings/new"
              className="inline-flex min-h-11 items-center rounded-md bg-blue-600 px-4 text-sm text-white"
            >
              Tambah Booking
            </Link>
          )}
        </div>
      </div>
    </form>
  );
}
