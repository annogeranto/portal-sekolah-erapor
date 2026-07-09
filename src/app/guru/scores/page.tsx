import { redirect } from "next/navigation";
import { getCurrentUser, isTeacher } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ScoreForm } from "./ScoreForm";
import { Role } from "@prisma/client";

export default async function ScoresPage() {
  const user = await getCurrentUser();
  if (!user || !([Role.ADMIN, Role.TEACHER] as Role[]).includes(user.role)) {
    redirect("/login");
  }

  const where = user.role === Role.TEACHER && isTeacher(user) ? { teacherId: user.teacher.id } : {};
  const classSubjects = await prisma.classSubject.findMany({
    where,
    include: { class: true, subject: true, teacher: { include: { user: true } } },
    orderBy: { class: { name: "asc" } },
  });

  const students = await prisma.student.findMany({
    include: { user: true },
    orderBy: { user: { name: "asc" } },
  });

  const recentScores = await prisma.score.findMany({
    take: 50,
    orderBy: { createdAt: "desc" },
    include: {
      student: { include: { user: true } },
      classSubject: { include: { class: true, subject: true } },
    },
  });

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold">Input Nilai</h1>
      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <ScoreForm classSubjects={classSubjects} students={students} />
      </section>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Riwayat Nilai Terbaru</h2>
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>
                <th className="pb-2">Siswa</th>
                <th className="pb-2">Mapel</th>
                <th className="pb-2">Jenis</th>
                <th className="pb-2">Nilai</th>
              </tr>
            </thead>
            <tbody>
              {recentScores.map((sc) => (
                <tr key={sc.id} className="border-t">
                  <td className="py-2">{sc.student.user.name}</td>
                  <td className="py-2">{sc.classSubject.subject.name} · {sc.classSubject.class.name}</td>
                  <td className="py-2">{sc.type}</td>
                  <td className="py-2">{sc.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
