import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { ScoreType } from "@prisma/client";

export async function buildEraporExport(classSubjectId: string) {
  const cs = await prisma.classSubject.findUnique({
    where: { id: classSubjectId },
    include: {
      class: true,
      subject: true,
      teacher: { include: { user: true } },
      scores: {
        include: { student: { include: { user: true } } },
      },
    },
  });
  if (!cs) return null;

  const students = await prisma.student.findMany({
    where: { classId: cs.classId },
    include: { user: true },
    orderBy: { user: { name: "asc" } },
  });

  const scoresByStudent: Record<
    string,
    { harian: { value: number; weight: number }[]; sumatif: { value: number; weight: number }[] }
  > = {};

  for (const s of students) {
    scoresByStudent[s.id] = { harian: [], sumatif: [] };
  }

  for (const sc of cs.scores) {
    const bucket = sc.type === ScoreType.HARIAN ? "harian" : "sumatif";
    if (!scoresByStudent[sc.studentId]) scoresByStudent[sc.studentId] = { harian: [], sumatif: [] };
    scoresByStudent[sc.studentId][bucket].push({ value: sc.value, weight: sc.weight });
  }

  function weightedAverage(items: { value: number; weight: number }[]) {
    if (items.length === 0) return 0;
    const total = items.reduce((acc, it) => acc + it.value * it.weight, 0);
    const weightSum = items.reduce((acc, it) => acc + it.weight, 0);
    return weightSum ? Math.round(total / weightSum) : 0;
  }

  const rows = students.map((s) => {
    const h = weightedAverage(scoresByStudent[s.id].harian);
    const sm = weightedAverage(scoresByStudent[s.id].sumatif);
    const na = Math.round(h * (cs.weightDaily / 100) + sm * (cs.weightSum / 100));
    const kkm = cs.kkm ?? 0;
    const capaian = na >= kkm ? "Tercapai" : "Perlu Remedial";
    return {
      nisn: s.nisn || s.user.email,
      nama: s.user.name,
      harian: h,
      sumatif: sm,
      nilaiAkhir: na,
      kkm,
      capaian,
      deskripsi: `Nilai ${cs.subject.name}: ${na}`,
    };
  });

  const data = [
    [
      "NISN",
      "Nama",
      "Nilai Harian",
      "Nilai Sumatif",
      "Nilai Akhir",
      "KKM",
      "Capaian",
      "Deskripsi",
    ],
    ...rows.map((r) => [
      r.nisn,
      r.nama,
      r.harian,
      r.sumatif,
      r.nilaiAkhir,
      r.kkm,
      r.capaian,
      r.deskripsi,
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, cs.subject.name);
  const nodeBuffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return {
    buffer: new Uint8Array(nodeBuffer as Buffer),
    filename: `erapor_${cs.class.name}_${cs.subject.code}.xlsx`,
  };
}
