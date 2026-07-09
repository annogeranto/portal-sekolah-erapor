import { redirect } from "next/navigation";
import { getCurrentUser, isStudent } from "@/lib/auth";
import { NotificationList } from "@/components/NotificationList";

export default async function NotifikasiSiswaPage() {
  const user = await getCurrentUser();
  if (!user || !isStudent(user)) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-6 text-2xl font-semibold">Notifikasi</h1>
      <NotificationList userId={user.id} />
    </main>
  );
}
