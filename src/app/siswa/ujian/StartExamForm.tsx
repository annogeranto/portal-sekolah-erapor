"use client";

import { useActionState } from "react";
import { startExam } from "@/lib/actions";

export function StartExamForm({ examId }: { examId: string }) {
  const [state, formAction, pending] = useActionState(startExam, undefined);

  return (
    <form action={formAction}>
      <input type="hidden" name="examId" value={examId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-foreground px-3 py-1 text-sm text-background hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Memuat..." : "Mulai Ujian"}
      </button>
      {state?.message && <p className="mt-1 text-xs text-red-600">{state.message}</p>}
    </form>
  );
}
