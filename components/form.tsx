"use client";

import { useActionState, useId, type ReactNode } from "react";
import type { FormState } from "@/lib/form-state";

/** Viser resultatet af en action: besked, samlede fejl/advarsler. */
export function FormFeedback({ state }: { state: FormState }) {
  if (!state.message && !state.errors?.length) return null;
  const isError = !state.ok;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`rounded-md px-3 py-2 text-sm ${
        isError ? "bg-red-50 text-red-800" : state.errors?.length ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-800"
      }`}
    >
      {state.message && <p className="font-medium">{state.message}</p>}
      {state.errors && state.errors.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  state: FormState;
  defaultValue?: string | number;
  type?: string;
  min?: number;
  max?: number;
  className?: string;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
};

export function Field({ label, name, state, defaultValue, type = "text", min, max, className = "", autoComplete, required, hint }: FieldProps) {
  const error = state.fieldErrors?.[name];
  const id = `${name}-${useId()}`;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-xs font-medium text-zinc-600">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        min={min}
        max={max}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`rounded-md border px-2 py-1.5 text-base sm:text-sm ${
          type === "color" ? "h-9 w-full p-1" : ""
        } ${error ? "border-red-500" : "border-zinc-300"}`}
      />
      {hint && !error && <p className="text-xs text-zinc-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({ pending, children, variant = "primary" }: { pending: boolean; children: ReactNode; variant?: "primary" | "danger" }) {
  const styles =
    variant === "danger"
      ? "border border-red-300 text-red-700 hover:bg-red-50"
      : "bg-zinc-900 text-white hover:bg-zinc-700";
  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50 ${styles}`}
    >
      {pending ? "Gemmer…" : children}
    </button>
  );
}

export function useFormAction(action: (prev: FormState, formData: FormData) => Promise<FormState>) {
  return useActionState(action, {} as FormState);
}
