"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type AwbImportResponse,
  importAwbsAction,
} from "../awb-import-actions";

/** AWB Template Import and Import Data (provider's Kelola On Site buttons). */
export function AwbImportTools() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AwbImportResponse>();
  return (
    <details className="rounded-lg border bg-background p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-medium">
        Import AWB dari Excel
      </summary>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          setBusy(true);
          setResult(undefined);
          try {
            const response = await importAwbsAction(new FormData(form));
            setResult(response);
            if (response.ok) form.reset();
          } catch {
            setResult({
              ok: false,
              message:
                "Permintaan gagal. Periksa daftar AWB sebelum mengulang.",
              issues: [],
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        <Button asChild variant="template" className="min-h-11">
          <a href="/transactions/template" download>
            Template Import
          </a>
        </Button>
        <div className="grid gap-1">
          <Label htmlFor="awb-import-file">Import Data</Label>
          <Input
            id="awb-import-file"
            name="file"
            type="file"
            accept=".xlsx,.xls"
            required
            className="min-h-11"
          />
        </div>
        <Button type="submit" className="min-h-11" disabled={busy}>
          {busy ? "Mengimpor…" : "Import"}
        </Button>
      </form>
      {result && (
        <div className="mt-2 grid gap-2">
          <output
            className={`block text-sm ${result.ok ? "text-primary" : "text-destructive"}`}
          >
            {result.message}
          </output>
          {result.issues.length > 0 && (
            <ul
              aria-label="Daftar kesalahan import"
              className="max-h-72 overflow-auto rounded-md border border-destructive p-3 text-sm"
            >
              {result.issues.map((issue, index) => (
                <li
                  key={`${issue.line}-${issue.column}-${index}`}
                  className="py-1"
                >
                  <span className="font-medium">
                    {issue.column
                      ? `Baris ${issue.line}, kolom ${issue.column} (${issue.header}):`
                      : `Baris ${issue.line}:`}
                  </span>{" "}
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </details>
  );
}
