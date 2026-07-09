import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { roleLabels } from "@/lib/definitions";
import { UserForm } from "./UserForm";
import { Role } from "@prisma/client";

export default async function UsersPage() {
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) redirect("/login");

  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" } });
  const classes = await prisma.class.findMany({ orderBy: { name: "asc" } });

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Kelola Pengguna</h1>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
          <h2 className="mb-4 font-medium">Buat Pengguna Baru</h2>
          <UserForm classes={classes} />
        </div>
        <div className="rounded-lg border bg-white p-6 dark:bg-zinc-900">
          <h2 className="mb-4 font-medium">Daftar Pengguna</h2>
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th className="pb-2">Nama</th>
                  <th className="pb-2">Email</th>
                  <th className="pb-2">Peran</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t">
                    <td className="py-2">{u.name}</td>
                    <td className="py-2">{u.email}</td>
                    <td className="py-2">{roleLabels[u.role]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
