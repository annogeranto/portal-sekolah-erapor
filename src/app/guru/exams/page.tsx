import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser, isTeacher } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createExam } from "@/lib/actions";
import { Form } from "@/components/Form";
import { Role } from "@prisma/client";

export default async function ExamsPage() {
  const user = await getCurrentUser();
  if (!user || !([Role.ADMIN, Role.TEACHER] as Role[]).includes(user.role)) {
    redirect("/login");
  }

  const where = user.role === Role.TEACHER && isTeacher(user) ? { teacherId: user.teacher.id } : {};
  const classSubjects = await prisma.classSubject.findMany({
    where,
    include: {
      class: true,
      subject: true,
      teacher: { include: { user: true } },
      exams: { include: { questions: true, _count: { select: { attempts: true } } } },
    },
    orderBy: { class: { name: "asc" } },
  });

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold">Ujian / CBT</h1>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Buat Ujian Baru</h2>
        <Form action={createExam} submitLabel="Buat Ujian">
          <div>
            <label className="block text-sm font-medium">Judul Ujian</label>
            <input name="title" required className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Pembelajaran</label>
            <select name="classSubjectId" required className="mt-1 w-full rounded-md border p-2">
              <option value="">Pilih pembelajaran</option>
              {classSubjects.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.class.name} - {cs.subject.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Durasi (menit)</label>
            <input name="durationMinutes" type="number" min={1} defaultValue="60" required className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Maksimal Percobaan</label>
            <input name="maxAttempts" type="number" min={1} defaultValue="1" required className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Petunjuk</label>
            <textarea name="instructions" rows={3} className="mt-1 w-full rounded-md border p-2" />
          </div>
        </Form>
      </section>

      <section className="space-y-4">
        {classSubjects.map((cs) => (
          <div key={cs.id} className="rounded-lg border bg-white p-4 dark:bg-zinc-900">
            <h2 className="font-medium">{cs.class.name} - {cs.subject.name}</h2>
            <div className="mt-2 space-y-2">
              {cs.exams.length === 0 && <p className="text-sm text-zinc-500">Belum ada ujian.</p>}
              {cs.exams.map((exam) => (
                <div key={exam.id} className="flex items-center justify-between rounded-md border p-3">
                  <div>
                    <div className="font-medium">{exam.title}</div>
                    <div className="text-sm text-zinc-500">
                      {exam.questions.length} soal · {exam.durationMinutes} menit · {" "}
                      {exam._count.attempts} percobaan · {exam.isActive ? "Aktif" : "Nonaktif"}
                    </div>
                  </div>
                  <Link href={`/guru/exams/${exam.id}/questions`} className="rounded-md bg-foreground px-3 py-1 text-sm text-background hover:opacity-90">
                    Kelola Soal
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
