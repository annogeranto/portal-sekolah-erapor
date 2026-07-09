"use client";

import { useState, useMemo } from "react";
import { createScore } from "@/lib/actions";
import { Form } from "@/components/Form";

type ClassSubject = {
  id: string;
  class: { id: string; name: string };
  subject: { name: string };
  teacher?: { user: { name: string } } | null;
  kkm: number | null;
  weightDaily: number;
  weightSum: number;
};

type Student = {
  id: string;
  user: { name: string };
  classId: string;
};

export function ScoreForm({
  classSubjects,
  students,
}: {
  classSubjects: ClassSubject[];
  students: Student[];
}) {
  const [csId, setCsId] = useState("");
  const selected = useMemo(
    () => classSubjects.find((c) => c.id === csId),
    [csId, classSubjects]
  );
  const filteredStudents = useMemo(
    () => students.filter((s) => s.classId === selected?.class.id),
    [selected, students]
  );

  return (
    <Form action={createScore} submitLabel="Simpan Nilai">
      <div>
        <label className="block text-sm font-medium">Pembelajaran</label>
        <select
          name="classSubjectId"
          required
          value={csId}
          onChange={(e) => setCsId(e.target.value)}
          className="mt-1 w-full rounded-md border p-2"
        >
          <option value="">Pilih pembelajaran</option>
          {classSubjects.map((cs) => (
            <option key={cs.id} value={cs.id}>
              {cs.class.name} - {cs.subject.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium">Siswa</label>
        <select name="studentId" required className="mt-1 w-full rounded-md border p-2">
          <option value="">Pilih siswa</option>
          {filteredStudents.map((s) => (
            <option key={s.id} value={s.id}>
              {s.user.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium">Jenis Nilai</label>
        <select name="type" required className="mt-1 w-full rounded-md border p-2">
          <option value="HARIAN">Harian</option>
          <option value="SUMATIF">Sumatif</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium">Nilai (0-100)</label>
        <input name="value" type="number" min={0} max={100} required className="mt-1 w-full rounded-md border p-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Bobot</label>
        <input name="weight" type="number" min={0} max={100} defaultValue="100" required className="mt-1 w-full rounded-md border p-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Deskripsi (opsional)</label>
        <input name="description" className="mt-1 w-full rounded-md border p-2" />
      </div>
    </Form>
  );
}
