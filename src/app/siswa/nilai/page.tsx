import { redirect } from "next/navigation";
import { getCurrentUser, isStudent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export default async function StudentScoresPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.STUDENT || !isStudent(user)) redirect("/login");

  const scores = await prisma.score.findMany({
    where: { studentId: user.student.id },
    include: { classSubject: { include: { class: true, subject: true } } },
    orderBy: { createdAt: "desc" },
  });

  const grouped = scores.reduce(
    (acc, sc) => {
      if (!acc[sc.classSubjectId]) {
        acc[sc.classSubjectId] = { classSubject: sc.classSubject, harian: [], sumatif: [] };
      }
      const bucket = sc.type === "HARIAN" ? "harian" : "sumatif";
      acc[sc.classSubjectId][bucket].push({ value: sc.value, weight: sc.weight });
      return acc;
    },
    {} as Record<
      string,
      {
        classSubject: (typeof scores)[0]["classSubject"];
        harian: { value: number; weight: number }[];
        sumatif: { value: number; weight: number }[];
      }
    >
  );

  function avg(items: { value: number; weight: number }[]) {
    const w = items.reduce((a, b) => a + b.weight, 0);
    return w ? Math.round(items.reduce((a, b) => a + b.value * b.weight, 0) / w) : 0;
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-semibold">Nilai Saya</h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">Kelas {user.student.class?.name}</p>

      <div className="space-y-4">
        {Object.values(grouped).map((g) => {
          const h = avg(g.harian);
          const s = avg(g.sumatif);
          const na = Math.round(h * (g.classSubject.weightDaily / 100) + s * (g.classSubject.weightSum / 100));
          return (
            <div key={g.classSubject.id} className="rounded-lg border bg-white p-4 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{g.classSubject.subject.name}</h3>
                <span className="text-sm text-zinc-500">{g.classSubject.class.name}</span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2 text-sm">
                <div>Nilai Harian: <b>{h}</b></div>
                <div>Nilai Sumatif: <b>{s}</b></div>
                <div>Nilai Akhir: <b>{na}</b></div>
                <div>KKM: <b>{g.classSubject.kkm ?? "-"}</b></div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
