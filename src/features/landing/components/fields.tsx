"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type FieldProps = {
  id: string;
  name: string;
  label: string;
  defaultValue?: string | number;
  error?: string;
  hint?: string;
  multiline?: boolean;
  type?: string;
  maxLength?: number;
  required?: boolean;
  className?: string;
};

/** Label, input and its error message, wired for screen readers. */
export function Field({
  id,
  name,
  label,
  defaultValue,
  error,
  hint,
  multiline,
  type = "text",
  maxLength,
  required = true,
  className,
}: FieldProps) {
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const shared = {
    id,
    name,
    defaultValue,
    maxLength,
    required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  };
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {multiline ? <Textarea {...shared} /> : <Input type={type} {...shared} />}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormMessage({
  state,
}: {
  state: { ok: boolean | null; message: string };
}) {
  if (!state.message) return null;
  return (
    <output
      className={state.ok ? "block text-sm" : "block text-sm text-destructive"}
    >
      {state.message}
    </output>
  );
}
