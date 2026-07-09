import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-lg border bg-white p-8 shadow-sm dark:bg-zinc-900">
        <h1 className="mb-6 text-2xl font-semibold">Portal Sekolah</h1>
        <LoginForm />
        <p className="mt-4 text-center text-sm text-zinc-500">
          Prototipe: admin / guru / siswa / ortu
        </p>
      </div>
    </main>
  );
}
