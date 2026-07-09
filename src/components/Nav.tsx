import { getSession } from "@/lib/session";
import { roleLabels } from "@/lib/definitions";
import { getUnreadNotificationCount, logout } from "@/lib/actions";
import Link from "next/link";
import { NotificationBell } from "./NotificationBell";

export async function Nav() {
  const session = await getSession();
  if (!session) return null;

  const count = await getUnreadNotificationCount();

  return (
    <header className="border-b bg-white px-4 py-3 dark:bg-zinc-900">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <Link href="/dashboard" className="font-semibold">
          Portal Sekolah
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-zinc-600 dark:text-zinc-300">
            {session.name} &middot; {roleLabels[session.role]}
          </span>
          <NotificationBell userId={session.userId} initialCount={count} />
          <form action={logout}>
            <button
              type="submit"
              className="rounded-md border px-3 py-1 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Keluar
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
