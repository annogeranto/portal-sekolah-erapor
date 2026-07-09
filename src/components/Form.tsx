"use client";

import { useActionState, ReactNode } from "react";

type FormState = {
  errors?: Record<string, string[]>;
  message?: string;
  success?: boolean;
} | undefined;

export function Form({
  action,
  submitLabel,
  children,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {children}
      {state?.errors && (
        <div className="text-sm text-red-600">
          <ul className="list-inside list-disc">
            {Object.entries(state.errors).map(([k, v]) => (
              <li key={k}>
                {k}: {Array.isArray(v) ? v.join(", ") : v}
              </li>
            ))}
          </ul>
        </div>
      )}
      {state?.message && (
        <p className={state.success ? "text-sm text-green-600" : "text-sm text-red-600"}>
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-foreground px-4 py-2 text-background hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Memuat..." : submitLabel}
      </button>
    </form>
  );
}
