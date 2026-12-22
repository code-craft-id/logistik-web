"use client";

import { useEffect, useState } from "react";
import { SearchSelect } from "@/components/patterns/search-select";
import {
  searchCustomerOptionsAction,
  searchDistrictOptionsAction,
} from "../lookup-actions";

type Page = { rows: { id: number; name: string }[]; pages: number };
type Load = (
  search: string,
  page: number,
) => Promise<{ ok: true; data: Page } | { ok: false; message: string }>;

/** A select searched on the server page by page. Submits `name` (the id). */
function LookupPicker({
  name,
  label,
  load,
  placeholder,
  rowClassName,
  labelClassName,
}: {
  name: string;
  label: string;
  load: Load;
  placeholder?: string;
  rowClassName?: string;
  labelClassName?: string;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [options, setOptions] = useState<{ id: number; name: string }[]>([]);
  const [value, setValue] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!opened) return;
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    load(search, page)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setOptions(result.data.rows);
          setPages(result.data.pages);
        } else setError(result.message);
      })
      .catch(() => {
        if (!cancelled) setError("Pilihan gagal dimuat.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [opened, search, page, load]);
  return (
    <div className={rowClassName}>
      <label htmlFor={name} className={labelClassName}>
        {label}
      </label>
      <SearchSelect
        id={name}
        name={name}
        label={label}
        placeholder={placeholder}
        value={value}
        selectedLabel={selectedLabel}
        options={options}
        search={search}
        onSearchChange={(next) => {
          setOpened(true);
          setSearch(next);
          setPage(1);
        }}
        onValueChange={(next, text) => {
          setValue(next);
          setSelectedLabel(text);
        }}
        loading={loading}
        error={error}
        page={page}
        pages={pages}
        onPageChange={setPage}
      />
    </div>
  );
}

type PickerProps = {
  name?: string;
  label?: string;
  placeholder?: string;
  rowClassName?: string;
  labelClassName?: string;
};

/**
 * Customer field of Entry AWB and Tambah Booking. Customers are searched on
 * the server page by page, so a branch with thousands of customers can still
 * pick any of them. Submits `name` (customerId) like the old select.
 */
export function CustomerPicker({
  name = "customerId",
  label = "Customer",
  ...rest
}: PickerProps) {
  return (
    <LookupPicker
      name={name}
      label={label}
      load={searchCustomerOptionsAction}
      {...rest}
    />
  );
}

/**
 * Asal Pickup of Tambah Booking: a kecamatan picked from master data, as on
 * the provider's form. Submits `pickupDistrictId`.
 */
export function DistrictPicker({
  name = "pickupDistrictId",
  label = "Asal Pickup",
  placeholder = "Select Asal Pickup ...",
  ...rest
}: PickerProps) {
  return (
    <LookupPicker
      name={name}
      label={label}
      placeholder={placeholder}
      load={searchDistrictOptionsAction}
      {...rest}
    />
  );
}
