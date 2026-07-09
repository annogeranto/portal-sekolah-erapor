import Link from "next/link";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center p-6 text-center">
      <h1 className="mb-4 text-4xl font-semibold tracking-tight">Portal Sekolah</h1>
      <p className="mb-8 max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Prototipe integrasi portal sekolah dengan E-Rapor. Multi-role: Admin, Guru, Siswa, dan Orang Tua.
      </p>
      <Link
        href="/login"
        className="rounded-full bg-foreground px-6 py-3 text-background hover:opacity-90"
      >
        Masuk
      </Link>
    </main>
  );
}
