"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import {
  ClassSchema,
  ClassSubjectSchema,
  FormState,
  LoginSchema,
  ScoreSchema,
  StudentProfileSchema,
  SubjectSchema,
  UserSchema,
} from "@/lib/definitions";

function flattenErrors(error: z.ZodError<unknown>): Record<string, string[]> {
  const fieldErrors = error?.flatten?.().fieldErrors ?? {};
  return Object.fromEntries(
    Object.entries(fieldErrors).filter(([, v]) => Array.isArray(v) && v.length > 0)
  ) as Record<string, string[]>;
}

export async function login(
  state: FormState,
  formData: FormData
) {
  const validated = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  const user = await prisma.user.findUnique({
    where: { email: validated.data.email },
  });
  if (!user) return { message: "Email atau password salah" };

  const match = await bcrypt.compare(validated.data.password, user.password);
  if (!match) return { message: "Email atau password salah" };

  await createSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export async function createUser(
  state: FormState,
  formData: FormData
) {
  const data = Object.fromEntries(formData.entries());

  const validated = UserSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  const exists = await prisma.user.findUnique({
    where: { email: validated.data.email },
  });
  if (exists) return { message: "Email sudah terdaftar" };

  const hashed = await bcrypt.hash(validated.data.password, 10);

  const nisn = String(formData.get("studentNisn") || "");
  const classId = String(formData.get("studentClassId") || "");

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: validated.data.email,
        password: hashed,
        name: validated.data.name,
        role: validated.data.role,
      },
    });

    if (validated.data.role === Role.STUDENT) {
      const profile = StudentProfileSchema.safeParse({ nisn, classId });
      if (profile.success) {
        await tx.student.create({
          data: {
            userId: user.id,
            nisn: profile.data.nisn,
            classId: profile.data.classId,
          },
        });
      }
    }

    if (validated.data.role === Role.TEACHER) {
      await tx.teacher.create({ data: { userId: user.id } });
    }

    if (validated.data.role === Role.PARENT) {
      await tx.parent.create({ data: { userId: user.id } });
    }
  });

  revalidatePath("/admin");
  return { success: true, message: `Pengguna ${validated.data.name} berhasil dibuat` };
}

export async function createClass(
  state: FormState,
  formData: FormData
) {
  const data = Object.fromEntries(formData.entries());
  const validated = ClassSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  await prisma.class.create({ data: validated.data });
  revalidatePath("/admin");
  return { success: true, message: "Kelas berhasil dibuat" };
}

export async function createSubject(
  state: FormState,
  formData: FormData
) {
  const data = Object.fromEntries(formData.entries());
  const validated = SubjectSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  await prisma.subject.create({ data: validated.data });
  revalidatePath("/admin");
  return { success: true, message: "Mata pelajaran berhasil dibuat" };
}

export async function assignClassSubject(
  state: FormState,
  formData: FormData
) {
  const data = Object.fromEntries(formData.entries());
  const validated = ClassSubjectSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  try {
    await prisma.classSubject.create({
      data: {
        classId: validated.data.classId,
        subjectId: validated.data.subjectId,
        teacherId: validated.data.teacherId || null,
        kkm: validated.data.kkm,
        weightDaily: validated.data.weightDaily,
        weightSum: validated.data.weightSum,
      },
    });
    revalidatePath("/guru");
    return { success: true, message: "Pembelajaran berhasil ditetapkan" };
  } catch {
    return { message: "Gagal: kelas dan mapel sudah terpasang atau data tidak valid" };
  }
}

export async function createScore(
  state: FormState,
  formData: FormData
) {
  const data = Object.fromEntries(formData.entries());
  const validated = ScoreSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  const [student, classSubject] = await Promise.all([
    prisma.student.findUnique({ where: { id: validated.data.studentId } }),
    prisma.classSubject.findUnique({ where: { id: validated.data.classSubjectId } }),
  ]);

  if (!student || !classSubject || student.classId !== classSubject.classId) {
    return { message: "Siswa tidak terdaftar pada kelas pembelajaran ini" };
  }

  await prisma.score.create({
    data: {
      studentId: validated.data.studentId,
      classSubjectId: validated.data.classSubjectId,
      type: validated.data.type,
      value: validated.data.value,
      weight: validated.data.weight,
      description: validated.data.description,
    },
  });

  revalidatePath("/guru/scores");
  return { success: true, message: "Nilai berhasil disimpan" };
}
