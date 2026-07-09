"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { recordWarning, submitExam } from "@/lib/actions";
import { Prisma } from "@prisma/client";

type ExamAttemptPayload = Prisma.ExamAttemptGetPayload<{
  include: {
    exam: {
      include: {
        questions: true;
        classSubject: { include: { class: true; subject: true } };
      };
    };
    student: { include: { user: true } };
    answers: true;
  };
}>;

export function ExamTaker({
  attempt,
  questionOrder,
  optionOrders,
  prefill,
}: {
  attempt: NonNullable<ExamAttemptPayload>;
  questionOrder: string[];
  optionOrders: Record<string, string[]>;
  prefill: Record<string, string>;
}) {
  const router = useRouter();
  const [fullscreen, setFullscreen] = useState(false);
  const [warning, setWarning] = useState(attempt.warningCount);
  const [answers, setAnswers] = useState<Record<string, string>>(prefill);
  const [timeLeft, setTimeLeft] = useState(0);
  const [started, setStarted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const visibilityTimer = useRef<number | null>(null);

  const durationMs = attempt.exam.durationMinutes * 60 * 1000;
  const endTime = new Date(attempt.startedAt).getTime() + durationMs;

  const enterFullscreen = async () => {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if ((el as unknown as { webkitRequestFullscreen: () => void }).webkitRequestFullscreen) {
        (el as unknown as { webkitRequestFullscreen: () => void }).webkitRequestFullscreen();
      }
    } catch {
      /* fullscreen may be blocked */
    }
  };

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const formData = new FormData();
    formData.set("token", attempt.token);
    formData.set("answers", JSON.stringify(answers));
    await submitExam(formData);
  }, [answers, attempt.token, submitting]);

  const sendWarning = useCallback(
    async (reason?: string) => {
      const formData = new FormData();
      formData.set("token", attempt.token);
      if (reason) formData.set("reason", reason);
      const res = await recordWarning(formData);
      if (res && "aborted" in res && res.aborted) {
        router.replace(`/siswa/ujian/${attempt.token}/result`);
      } else if (res && "warningCount" in res) {
        setWarning(res.warningCount as number);
      }
    },
    [attempt.token, router]
  );

  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, endTime - Date.now());
      setTimeLeft(remaining);
      if (remaining <= 0) {
        handleSubmit();
      }
    };
    const interval = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(interval);
  }, [endTime, handleSubmit]);

  useEffect(() => {
    const onFullscreen = () => {
      const active = Boolean(document.fullscreenElement);
      setFullscreen(active);
      if (!active && started) {
        sendWarning("keluar-fullscreen");
      }
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, [sendWarning, started]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        visibilityTimer.current = window.setTimeout(() => {
          if (document.hidden) sendWarning("pindah-tab");
        }, 800);
      } else if (visibilityTimer.current) {
        window.clearTimeout(visibilityTimer.current);
        visibilityTimer.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [sendWarning]);

  useEffect(() => {
    const onContext = (e: MouseEvent) => e.preventDefault();
    const onSelect = (e: Event) => e.preventDefault();
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.ctrlKey &&
        ["c", "x", "v", "C", "X", "V"].includes(e.key)
      ) {
        e.preventDefault();
      }
      if (e.key === "F5" || (e.ctrlKey && e.key.toLowerCase() === "r")) {
        e.preventDefault();
      }
    };
    document.addEventListener("contextmenu", onContext);
    document.addEventListener("selectstart", onSelect);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("contextmenu", onContext);
      document.removeEventListener("selectstart", onSelect);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const onStart = async () => {
    await enterFullscreen();
    setStarted(true);
  };

  const orderedQuestions = questionOrder
    .map((id) => attempt.exam.questions.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  function formatTime(ms: number) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  if (!started) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-semibold">{attempt.exam.title}</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          {attempt.exam.classSubject.subject.name} · {attempt.exam.durationMinutes} menit · {attempt.exam.questions.length} soal
        </p>
        <div className="mt-6 max-w-md rounded-lg border p-4 text-sm">
          Aturan ujian:
          <ul className="mt-2 list-inside list-disc text-left">
            <li>Soal dan pilihan jawaban diacak setiap siswa.</li>
            <li>Layar ujian wajib full screen.</li>
            <li>Jangan keluar dari tab/browser (maks. 2 peringatan).</li>
            <li>Right-click, copy/paste, dan reload halaman dinonaktifkan.</li>
          </ul>
        </div>
        <button
          onClick={onStart}
          disabled={submitting}
          className="mt-6 rounded-md bg-foreground px-6 py-2 text-background hover:opacity-90 disabled:opacity-50"
        >
          Mulai Ujian
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 p-6 dark:bg-black">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="font-semibold">{attempt.exam.title}</h1>
          <div className="font-mono text-red-600">{formatTime(timeLeft)}</div>
        </div>

        {!fullscreen && (
          <div className="mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
            Layar bukan fullscreen. Klik Full Screen.
            <button onClick={enterFullscreen} className="ml-3 rounded bg-red-700 px-2 py-1 text-white">
              Full Screen
            </button>
          </div>
        )}

        {warning > 0 && (
          <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Peringatan: {warning} / 2 (langgaran ke-3 akan mengakhiri ujian)
          </div>
        )}

        <ol className="space-y-6">
          {orderedQuestions.map((q, i) => {
            const opts = optionOrders[q.id] ?? (JSON.parse(q.options) as string[]);
            return (
              <li key={q.id} className="rounded-lg border bg-white p-4 dark:bg-zinc-900">
                <p className="font-medium">
                  {i + 1}. {q.text}
                </p>
                <div className="mt-2 space-y-1">
                  {opts.map((opt) => (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2 rounded border p-2 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{opt}</span>
                    </label>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-md bg-foreground px-4 py-2 text-background hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : "Selesai & Kumpulkan"}
          </button>
        </div>
      </div>
    </main>
  );
}
