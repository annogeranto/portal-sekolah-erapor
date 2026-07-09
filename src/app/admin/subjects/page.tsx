import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { createSubject, assignClassSubject } from "@/lib/actions";
import { Form } from "@/components/Form";
import { Role } from "@prisma/client";

export default async function SubjectsPage() {
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) redirect("/login");

  const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });
  const classes = await prisma.class.findMany({ orderBy: { name: "asc" } });
  const teachers = await prisma.teacher.findMany({
    include: { user: true },
    orderBy: { user: { name: "asc" } },
  });

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold">Kelola Mapel</h1>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Tambah Mata Pelajaran</h2>
        <Form action={createSubject} submitLabel="Simpan Mapel">
          <div>
            <label className="block text-sm font-medium">Kode Mapel</label>
            <input name="code" required className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Nama Mapel</label>
            <input name="name" required className="mt-1 w-full rounded-md border p-2" />
          </div>
        </Form>
      </section>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Pembelajaran Kelas (Guru + Mapel)</h2>
        <Form action={assignClassSubject} submitLabel="Tetapkan Pembelajaran">
          <div>
            <label className="block text-sm font-medium">Kelas</label>
            <select name="classId" required className="mt-1 w-full rounded-md border p-2">
              <option value="">Pilih kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Mata Pelajaran</label>
            <select name="subjectId" required className="mt-1 w-full rounded-md border p-2">
              <option value="">Pilih mapel</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Guru (opsional)</label>
            <select name="teacherId" className="mt-1 w-full rounded-md border p-2">
              <option value="">Pilih guru</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.user.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">KKM</label>
            <input name="kkm" type="number" min={0} max={100} className="mt-1 w-full rounded-md border p-2" placeholder="70" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Bobot Harian (%)</label>
              <input name="weightDaily" type="number" min={0} max={100} defaultValue="50" className="mt-1 w-full rounded-md border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium">Bobot Sumatif (%)</label>
              <input name="weightSum" type="number" min={0} max={100} defaultValue="50" className="mt-1 w-full rounded-md border p-2" />
            </div>
          </div>
        </Form>
      </section>

      <section className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
        <h2 className="mb-4 font-medium">Daftar Mapel</h2>
        <ul className="divide-y text-sm">
          {subjects.map((s) => (
            <li key={s.id} className="py-2">
              {s.name} <span className="text-zinc-500">({s.code})</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
