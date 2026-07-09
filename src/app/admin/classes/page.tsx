import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { createClass } from "@/lib/actions";
import { Form } from "@/components/Form";
import { Role } from "@prisma/client";

export default async function ClassesPage() {
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) redirect("/login");

  const classes = await prisma.class.findMany({ orderBy: { name: "asc" } });

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Kelola Kelas</h1>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
          <h2 className="mb-4 font-medium">Tambah Kelas</h2>
          <Form action={createClass} submitLabel="Simpan Kelas">
            <div>
              <label className="block text-sm font-medium">Nama Kelas</label>
              <input name="name" required className="mt-1 w-full rounded-md border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium">Jenjang/Tingkat</label>
              <input name="level" className="mt-1 w-full rounded-md border p-2" placeholder="VII, VIII, IX" />
            </div>
            <div>
              <label className="block text-sm font-medium">Tahun Ajaran</label>
              <input name="academicYear" className="mt-1 w-full rounded-md border p-2" placeholder="2026/2027" />
            </div>
          </Form>
        </div>
        <div className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
          <h2 className="mb-4 font-medium">Daftar Kelas</h2>
          <ul className="divide-y text-sm">
            {classes.map((c) => (
              <li key={c.id} className="py-2">
                {c.name} <span className="text-zinc-500">({c.level ?? "-"} · {c.academicYear ?? "-"})</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
