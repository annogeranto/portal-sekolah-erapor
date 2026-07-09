import { redirect, notFound } from "next/navigation";
import { getCurrentUser, isTeacher } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createQuestion } from "@/lib/actions";
import { Form } from "@/components/Form";
import { Role } from "@prisma/client";

export default async function ExamQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !([Role.ADMIN, Role.TEACHER] as Role[]).includes(user.role)) redirect("/login");

  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      classSubject: { include: { class: true, subject: true, teacher: true } },
      questions: { orderBy: { order: "asc" } },
    },
  });
  if (!exam) notFound();

  if (
    user.role === Role.TEACHER &&
    isTeacher(user) &&
    exam.classSubject.teacherId !== user.teacher.id
  ) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-semibold">{exam.title}</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {exam.classSubject.class.name} - {exam.classSubject.subject.name} · {exam.durationMinutes} menit
        </p>
      </div>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Tambah Soal</h2>
        <Form action={createQuestion} submitLabel="Simpan Soal">
          <input type="hidden" name="examId" value={exam.id} />
          <div>
            <label className="block text-sm font-medium">Pertanyaan</label>
            <textarea name="text" required rows={3} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Pilihan Jawaban (satu baris per pilihan)</label>
            <textarea
              name="options"
              required
              rows={4}
              placeholder="A. Jakarta
B. Bandung
C. Surabaya
D. Medan"
              className="mt-1 w-full rounded-md border p-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Jawaban Benar (salin teks pilihan)</label>
            <input
              name="correctAnswer"
              className="mt-1 w-full rounded-md border p-2"
              placeholder="A. Jakarta"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Bobot</label>
              <input name="weight" type="number" min={0} defaultValue="1" className="mt-1 w-full rounded-md border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium">Nomor Urut</label>
              <input name="order" type="number" min={0} defaultValue={exam.questions.length} className="mt-1 w-full rounded-md border p-2" />
            </div>
          </div>
        </Form>
      </section>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Daftar Soal</h2>
        <ol className="list-inside list-decimal space-y-4 text-sm">
          {exam.questions.map((q) => (
            <li key={q.id} className="rounded-md border p-3">
              <p className="font-medium">{q.text}</p>
              <ul className="mt-1 list-inside list-[lower-alpha]">
                {(JSON.parse(q.options) as string[]).map((opt, idx) => (
                  <li key={idx} className={opt === q.correctAnswer ? "font-semibold text-green-600" : ""}>
                    {opt}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
