import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import Link from "next/link";

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const attempt = await prisma.examAttempt.findUnique({
    where: { token },
    include: {
      exam: { include: { classSubject: { include: { class: true, subject: true } } } },
      student: { include: { user: true } },
    },
  });

  if (!attempt || attempt.student.user.id !== session.userId) redirect("/siswa/ujian");

  return (
    <main className="mx-auto max-w-2xl p-6 text-center">
      <h1 className="text-2xl font-semibold">Hasil Ujian</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        {attempt.exam.title} · {attempt.exam.classSubject.subject.name}
      </p>

      <div className="mt-6 rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <div className="text-4xl font-bold">{attempt.score ?? "-"}</div>
        <div className="text-sm text-zinc-500">dari 100</div>
        <div className="mt-4 text-sm">
          Status: <b>{attempt.status}</b>
          {attempt.warningCount > 0 && <span className="text-amber-600"> · Peringatan: {attempt.warningCount}</span>}
        </div>
      </div>

      <Link href="/dashboard" className="mt-6 inline-block rounded-md bg-foreground px-4 py-2 text-background hover:opacity-90">
        Kembali ke Dashboard
      </Link>
    </main>
  );
}
