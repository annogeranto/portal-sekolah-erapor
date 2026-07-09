import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser, isStudent, isParent } from "@/lib/auth";
import { roleLabels } from "@/lib/definitions";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const counts =
    user.role === Role.ADMIN
      ? await prisma.$transaction([
          prisma.user.count(),
          prisma.class.count(),
          prisma.subject.count(),
          prisma.classSubject.count(),
        ])
      : null;

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Halo, {user.name}</h1>
      <p className="mb-8 text-zinc-600 dark:text-zinc-400">
        Peran: {roleLabels[user.role]}
      </p>

      {user.role === Role.ADMIN && counts && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card label="Pengguna" value={counts[0]} />
          <Card label="Kelas" value={counts[1]} />
          <Card label="Mapel" value={counts[2]} />
          <Card label="Pembelajaran" value={counts[3]} />
        </section>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {user.role === Role.ADMIN && (
          <>
            <ActionCard href="/admin/users" title="Kelola Pengguna" desc="Buat akun guru, siswa, dan orang tua" />
            <ActionCard href="/admin/classes" title="Kelola Kelas" desc="Tambah kelas dan tahun ajaran" />
            <ActionCard href="/admin/subjects" title="Kelola Mapel" desc="Tambah mata pelajaran" />
            <ActionCard href="/guru/scores" title="Penilaian" desc="Input nilai harian & sumatif" />
            <ActionCard href="/guru/exams" title="Ujian / CBT" desc="Buat dan kelola ujian" />
          </>
        )}
        {user.role === Role.TEACHER && (
          <>
            <ActionCard href="/guru/scores" title="Input Nilai" desc="Catat nilai harian dan sumatif" />
            <ActionCard href="/guru/export" title="E-Rapor Linker" desc="Unduh format Excel untuk E-Rapor" />
            <ActionCard href="/guru/exams" title="Ujian / CBT" desc="Buat dan kelola ujian" />
          </>
        )}
        {user.role === Role.STUDENT && isStudent(user) && (
          <>
            <ActionCard href="/siswa/nilai" title="Lihat Nilai" desc={`Kelas ${user.student.class?.name ?? "-"}`} />
            <ActionCard href="/siswa/ujian" title="Ikut Ujian" desc="CBT dengan anti-kecurangan" />
            <ActionCard href="/siswa/notifikasi" title="Notifikasi" desc="Pemberitahuan nilai dan pengumuman" />
          </>
        )}
        {user.role === Role.PARENT && isParent(user) && (
          <>
            <ActionCard href="/orang-tua" title="Monitor Anak" desc={`Jumlah anak: ${user.parent.children.length}`} />
            <ActionCard href="/orang-tua/notifikasi" title="Notifikasi" desc="Pemberitahuan perkembangan anak" />
          </>
        )}
      </section>
    </main>
  );
}

function Card({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-white p-4 dark:bg-zinc-900">
      <div className="text-sm text-zinc-500">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}

function ActionCard({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="block rounded-lg border bg-white p-4 hover:border-foreground dark:bg-zinc-900">
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-zinc-500">{desc}</p>
    </Link>
  );
}
