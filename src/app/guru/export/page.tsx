import { redirect } from "next/navigation";
import { getCurrentUser, isTeacher } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export default async function ExportPage() {
  const user = await getCurrentUser();
  if (!user || !([Role.ADMIN, Role.TEACHER] as Role[]).includes(user.role)) {
    redirect("/login");
  }

  const where = user.role === Role.TEACHER && isTeacher(user) ? { teacherId: user.teacher.id } : {};
  const classSubjects = await prisma.classSubject.findMany({
    where,
    include: { class: true, subject: true, scores: { include: { student: true } } },
    orderBy: { class: { name: "asc" } },
  });

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">E-Rapor Linker</h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">
        Pilih pembelajaran untuk mengunduh file Excel nilai siswa. File ini siap diimpor ke aplikasi E-Rapor.
      </p>

      <div className="space-y-4">
        {classSubjects.map((cs) => {
          const studentCount = new Set(cs.scores.map((s) => s.studentId)).size;
          return (
            <div key={cs.id} className="flex flex-col gap-3 rounded-lg border bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-zinc-900">
              <div>
                <h3 className="font-medium">{cs.class.name} - {cs.subject.name}</h3>
                <p className="text-sm text-zinc-500">
                  KKM: {cs.kkm ?? "-"} · Bobot Harian: {cs.weightDaily}% · Bobot Sumatif: {cs.weightSum}% · {studentCount} siswa dinilai
                </p>
              </div>
              <a
                href={`/api/erapor/export?classSubjectId=${cs.id}`}
                className="rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90"
              >
                Download Format E-Rapor
              </a>
            </div>
          );
        })}
      </div>
    </main>
  );
}
