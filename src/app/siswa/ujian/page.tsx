import { redirect } from "next/navigation";
import { getCurrentUser, isStudent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StartExamForm } from "./StartExamForm";
import { Role } from "@prisma/client";

export default async function StudentExamsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.STUDENT || !isStudent(user)) redirect("/login");

  const classSubjects = await prisma.classSubject.findMany({
    where: { classId: user.student.classId },
    include: {
      subject: true,
      exams: {
        where: { isActive: true },
        include: {
          _count: { select: { questions: true } },
          attempts: { where: { studentId: user.student.id } },
        },
      },
    },
  });

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-semibold">Ujian Saya</h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">Kelas {user.student.class?.name}</p>

      <div className="space-y-4">
        {classSubjects.flatMap((cs) =>
          cs.exams.map((exam) => {
            const hasSubmitted = exam.attempts.some((a) => a.status === "SUBMITTED" || a.status === "ABORTED");
            const activeToken = exam.attempts.find((a) => a.status === "STARTED")?.token;

            return (
              <div key={exam.id} className="rounded-lg border bg-white p-4 dark:bg-zinc-900">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-medium">{exam.title}</h3>
                    <p className="text-sm text-zinc-500">
                      {cs.subject.name} · {exam._count.questions} soal · {exam.durationMinutes} menit
                    </p>
                    {exam.instructions && (
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{exam.instructions}</p>
                    )}
                  </div>
                  <div className="shrink-0">
                    {activeToken ? (
                      <a
                        href={`/siswa/ujian/${activeToken}`}
                        className="inline-block rounded-md bg-foreground px-3 py-1 text-sm text-background hover:opacity-90"
                      >
                        Lanjutkan
                      </a>
                    ) : hasSubmitted ? (
                      <span className="inline-block rounded-md bg-zinc-200 px-3 py-1 text-sm text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        Sudah mengerjakan
                      </span>
                    ) : (
                      <StartExamForm examId={exam.id} />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
