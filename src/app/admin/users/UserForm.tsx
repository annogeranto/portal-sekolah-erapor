"use client";

import { useState } from "react";
import { createUser } from "@/lib/actions";
import { Form } from "@/components/Form";
import { Role } from "@prisma/client";
import { roleLabels } from "@/lib/definitions";

export function UserForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [role, setRole] = useState<Role | "">("");

  return (
    <Form action={createUser} submitLabel="Buat Pengguna">
      <div>
        <label className="block text-sm font-medium">Nama</label>
        <input name="name" required className="mt-1 w-full rounded-md border p-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Email</label>
        <input name="email" type="email" required className="mt-1 w-full rounded-md border p-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Password</label>
        <input name="password" type="password" required className="mt-1 w-full rounded-md border p-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Peran</label>
        <select
          name="role"
          required
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className="mt-1 w-full rounded-md border p-2"
        >
          <option value="">Pilih peran</option>
          {Object.values(Role).map((r) => (
            <option key={r} value={r}>
              {roleLabels[r]}
            </option>
          ))}
        </select>
      </div>

      {role === Role.STUDENT && (
        <>
          <div>
            <label className="block text-sm font-medium">NISN</label>
            <input name="studentNisn" required className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Kelas</label>
            <select name="studentClassId" required className="mt-1 w-full rounded-md border p-2">
              <option value="">Pilih kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </Form>
  );
}
