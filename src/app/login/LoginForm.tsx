"use client";

import { useActionState } from "react";
import { login } from "@/lib/actions";

type FormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="block text-sm font-medium">Email</label>
        <input
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded-md border p-2"
          defaultValue="admin@example.com"
        />
        {state?.errors?.email && (
          <p className="text-sm text-red-600">{state.errors.email.join(", ")}</p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium">Password</label>
        <input
          name="password"
          type="password"
          required
          className="mt-1 w-full rounded-md border p-2"
          defaultValue="admin123"
        />
        {state?.errors?.password && (
          <p className="text-sm text-red-600">{state.errors.password.join(", ")}</p>
        )}
      </div>
      {state?.message && <p className="text-sm text-red-600">{state.message}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-foreground px-4 py-2 text-background hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Memuat..." : "Masuk"}
      </button>
    </form>
  );
}
