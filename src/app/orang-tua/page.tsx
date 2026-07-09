import { redirect } from "next/navigation";
import { getCurrentUser, isParent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export default async function ParentPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.PARENT || !isParent(user)) redirect("/login");

  const childrenWithScores = await Promise.all(
    user.parent.children.map(async (link) => {
      const scores = await prisma.score.findMany({
        where: { studentId: link.student.id },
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

      return { student: link.student, grouped };
    })
  );

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-semibold">Monitor Anak</h1>

      {childrenWithScores.map((c) => {
        function avg(items: { value: number; weight: number }[]) {
          const w = items.reduce((a, b) => a + b.weight, 0);
          return w ? Math.round(items.reduce((a, b) => a + b.value * b.weight, 0) / w) : 0;
        }

        return (
          <section key={c.student.id} className="mt-6">
            <h2 className="mb-2 text-lg font-medium">
              {c.student.user.name} · Kelas {c.student.class?.name}
            </h2>
            <div className="space-y-3">
              {Object.values(c.grouped).map((g) => {
                const h = avg(g.harian);
                const s = avg(g.sumatif);
                const na = Math.round(h * (g.classSubject.weightDaily / 100) + s * (g.classSubject.weightSum / 100));
                return (
                  <div key={g.classSubject.id} className="rounded-lg border bg-white p-4 dark:bg-zinc-900">
                    <div className="font-medium">{g.classSubject.subject.name}</div>
                    <div className="mt-1 grid grid-cols-4 gap-2 text-sm">
                      <div>Harian: <b>{h}</b></div>
                      <div>Sumatif: <b>{s}</b></div>
                      <div>Akhir: <b>{na}</b></div>
                      <div>KKM: <b>{g.classSubject.kkm ?? "-"}</b></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
