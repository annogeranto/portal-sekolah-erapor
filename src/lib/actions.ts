"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession, getSession } from "@/lib/session";
import {
  ClassSchema,
  ClassSubjectSchema,
  ExamSchema,
  FormState,
  LoginSchema,
  QuestionSchema,
  ScoreSchema,
  StudentProfileSchema,
  SubjectSchema,
  UserSchema,
} from "@/lib/definitions";
import { headers } from "next/headers";
import { emitNotification } from "@/lib/socket";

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
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) {
    return { message: "Tidak berwenang" };
  }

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
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) {
    return { message: "Tidak berwenang" };
  }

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
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) {
    return { message: "Tidak berwenang" };
  }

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
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) {
    return { message: "Tidak berwenang" };
  }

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
  const session = await getSession();
  if (!session || (session.role !== Role.ADMIN && session.role !== Role.TEACHER)) {
    return { message: "Tidak berwenang" };
  }

  const data = Object.fromEntries(formData.entries());
  const validated = ScoreSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  const [student, classSubject] = await Promise.all([
    prisma.student.findUnique({ where: { id: validated.data.studentId } }),
    prisma.classSubject.findUnique({ where: { id: validated.data.classSubjectId }, include: { subject: true } }),
  ]);

  if (!student || !classSubject || student.classId !== classSubject.classId) {
    return { message: "Siswa tidak terdaftar pada kelas pembelajaran ini" };
  }

  if (session.role === Role.TEACHER) {
    const teacher = await prisma.teacher.findUnique({ where: { userId: session.userId } });
    if (!teacher || classSubject.teacherId !== teacher.id) {
      return { message: "Tidak berwenang untuk kelas/mapel ini" };
    }
  }

  const studentWithParents = await prisma.student.findUnique({
    where: { id: validated.data.studentId },
    include: { user: true, parentLinks: { include: { parent: { include: { user: true } } } } },
  });

  const score = await prisma.score.create({
    data: {
      studentId: validated.data.studentId,
      classSubjectId: validated.data.classSubjectId,
      type: validated.data.type,
      value: validated.data.value,
      weight: validated.data.weight,
      description: validated.data.description,
    },
  });

  if (studentWithParents) {
    const title = `Nilai ${validated.data.type === "SUMATIF" ? "Sumatif" : "Harian"} baru`;
    const message = `Nilai ${validated.data.type.toLowerCase()} ${validated.data.value} untuk ${studentWithParents.user.name} di mapel ${classSubject.subject?.name ?? ""}`;
    const data = JSON.stringify({
      scoreId: score.id,
      studentId: score.studentId,
      classSubjectId: score.classSubjectId,
      type: score.type,
      value: score.value,
    });

    const recipientUserIds = [studentWithParents.user.id];
    for (const link of studentWithParents.parentLinks) {
      if (link.parent.user) {
        recipientUserIds.push(link.parent.user.id);
      }
    }

    const notification = await prisma.notification.create({
      data: {
        type: "SCORE",
        title,
        message,
        data,
        recipients: {
          create: recipientUserIds.map((userId) => ({ userId })),
        },
      },
      include: { recipients: true },
    });

    for (const userId of recipientUserIds) {
      emitNotification(userId, {
        id: notification.id,
        type: "SCORE",
        title,
        message,
        data,
        read: false,
        createdAt: notification.createdAt,
      });
    }
  }

  revalidatePath("/guru/scores");
  return { success: true, message: "Nilai berhasil disimpan" };
}

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function createExam(
  state: FormState,
  formData: FormData
) {
  const session = await getSession();
  if (!session || (session.role !== Role.ADMIN && session.role !== Role.TEACHER)) {
    return { message: "Tidak berwenang" };
  }

  const data = Object.fromEntries(formData.entries());
  const validated = ExamSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  if (session.role === Role.TEACHER) {
    const teacher = await prisma.teacher.findUnique({ where: { userId: session.userId } });
    const cs = await prisma.classSubject.findUnique({
      where: { id: validated.data.classSubjectId },
      select: { teacherId: true },
    });
    if (!teacher || !cs || cs.teacherId !== teacher.id) {
      return { message: "Tidak berwenang untuk pembelajaran ini" };
    }
  }

  await prisma.exam.create({ data: validated.data });
  revalidatePath("/guru/exams");
  return { success: true, message: "Ujian berhasil dibuat" };
}

export async function createQuestion(
  state: FormState,
  formData: FormData
) {
  const session = await getSession();
  if (!session || (session.role !== Role.ADMIN && session.role !== Role.TEACHER)) {
    return { message: "Tidak berwenang" };
  }

  const data = Object.fromEntries(formData.entries());
  const validated = QuestionSchema.safeParse(data);
  if (!validated.success) {
    return { errors: flattenErrors(validated.error) };
  }

  const exam = await prisma.exam.findUnique({
    where: { id: validated.data.examId },
    include: { classSubject: true },
  });
  if (!exam) return { message: "Ujian tidak ditemukan" };

  if (session.role === Role.TEACHER) {
    const teacher = await prisma.teacher.findUnique({ where: { userId: session.userId } });
    if (!teacher || exam.classSubject.teacherId !== teacher.id) {
      return { message: "Tidak berwenang untuk ujian ini" };
    }
  }

  const options = String(validated.data.options)
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  if (options.length < 2) {
    return { message: "Minimal dua pilihan jawaban" };
  }

  await prisma.question.create({
    data: {
      examId: validated.data.examId,
      text: validated.data.text,
      options: JSON.stringify(options),
      correctAnswer: validated.data.correctAnswer,
      weight: validated.data.weight,
      order: validated.data.order,
    },
  });

  revalidatePath(`/guru/exams/${validated.data.examId}/questions`);
  return { success: true, message: "Soal berhasil ditambahkan" };
}

export async function startExam(
  state: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await getSession();
  if (!session || session.role !== Role.STUDENT) {
    return { message: "Hanya siswa yang dapat memulai ujian" };
  }

  const examId = String(formData.get("examId") || "");
  if (!examId) return { message: "Ujian tidak valid" };

  const [student, exam] = await Promise.all([
    prisma.student.findUnique({
      where: { userId: session.userId },
      include: { class: { include: { classSubjects: true } } },
    }),
    prisma.exam.findUnique({
      where: { id: examId },
      include: { questions: true, classSubject: true },
    }),
  ]);

  if (!student || !exam || !exam.isActive) {
    return { message: "Ujian tidak ditemukan atau tidak aktif" };
  }

  const assigned = student.class.classSubjects.some((cs) => cs.id === exam.classSubjectId);
  if (!assigned) {
    return { message: "Ujian ini tidak tersedia untuk kelas Anda" };
  }

  const active = await prisma.examAttempt.findFirst({
    where: { examId, studentId: student.id, status: "STARTED" },
  });
  if (active) {
    redirect(`/siswa/ujian/${active.token}`);
  }

  const attemptsCount = await prisma.examAttempt.count({
    where: { examId, studentId: student.id },
  });
  if (attemptsCount >= exam.maxAttempts) {
    return { message: "Anda sudah mencapai batas percobaan ujian" };
  }

  const questionIds = exam.questions.map((q) => q.id);
  const shuffledQuestionIds = shuffle(questionIds);
  const optionOrders: Record<string, string[]> = {};
  for (const q of exam.questions) {
    const opts = JSON.parse(q.options) as string[];
    optionOrders[q.id] = shuffle(opts);
  }

  const headersList = await headers();
  const ip = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown";

  const attempt = await prisma.examAttempt.create({
    data: {
      examId,
      studentId: student.id,
      questionOrder: JSON.stringify(shuffledQuestionIds),
      optionOrders: JSON.stringify(optionOrders),
      ipAddress: ip,
    },
  });

  redirect(`/siswa/ujian/${attempt.token}`);
}

export async function recordWarning(formData: FormData) {
  const token = String(formData.get("token") || "");
  if (!token) return { message: "Token tidak valid" };

  const attempt = await prisma.examAttempt.findUnique({
    where: { token },
    include: { student: { include: { user: true } } },
  });
  if (!attempt || attempt.status !== "STARTED") {
    return { message: "Ujian tidak aktif" };
  }

  const session = await getSession();
  if (!session || session.userId !== attempt.student.user.id) {
    return { message: "Tidak berwenang" };
  }

  const nextCount = attempt.warningCount + 1;
  if (nextCount >= 3) {
    await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: { status: "ABORTED", warningCount: nextCount, submittedAt: new Date() },
    });
    return { aborted: true, message: "Ujian dibatalkan karena pelanggaran ke-3" };
  }

  await prisma.examAttempt.update({
    where: { id: attempt.id },
    data: { warningCount: nextCount },
  });

  return { warningCount: nextCount };
}

export async function submitExam(formData: FormData) {
  const token = String(formData.get("token") || "");
  const answersJson = String(formData.get("answers") || "{}");
  if (!token) return { message: "Token tidak valid" };

  let answers: Record<string, string>;
  try {
    answers = JSON.parse(answersJson);
  } catch {
    return { message: "Jawaban tidak valid" };
  }

  const attempt = await prisma.examAttempt.findUnique({
    where: { token },
    include: {
      exam: { include: { questions: true } },
      student: { include: { user: true } },
      answers: true,
    },
  });

  if (!attempt || attempt.status !== "STARTED") {
    return { message: "Ujian tidak aktif atau sudah selesai" };
  }

  const session = await getSession();
  if (!session || session.userId !== attempt.student.user.id) {
    return { message: "Tidak berwenang" };
  }

  const questions = attempt.exam.questions;
  let score = 0;
  const totalWeight = questions.reduce((sum, q) => sum + q.weight, 0) || 1;

  await prisma.$transaction(async (tx) => {
    await tx.examAnswer.deleteMany({ where: { attemptId: attempt.id } });

    const answerData = questions
      .filter((q) => answers[q.id] !== undefined)
      .map((q) => ({
        attemptId: attempt.id,
        questionId: q.id,
        selectedOption: answers[q.id],
      }));

    await tx.examAnswer.createMany({ data: answerData });

    for (const q of questions) {
      const selected = answers[q.id];
      if (selected && q.correctAnswer && selected === q.correctAnswer) {
        score += q.weight;
      }
    }

    await tx.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "SUBMITTED",
        submittedAt: new Date(),
        score: Math.round((score / totalWeight) * 100),
      },
    });
  });

  redirect(`/siswa/ujian/${token}/result`);
}

export async function getNotifications() {
  const session = await getSession();
  if (!session) return [];

  const recipients = await prisma.notificationRecipient.findMany({
    where: { userId: session.userId },
    include: {
      notification: true,
    },
    orderBy: { notification: { createdAt: "desc" } },
    take: 50,
  });

  return recipients.map((r) => ({
    id: r.notification.id,
    recipientId: r.id,
    type: r.notification.type,
    title: r.notification.title,
    message: r.notification.message,
    data: r.notification.data,
    read: r.read,
    createdAt: r.notification.createdAt,
  }));
}

export async function getUnreadNotificationCount() {
  const session = await getSession();
  if (!session) return 0;

  return prisma.notificationRecipient.count({
    where: { userId: session.userId, read: false },
  });
}

export async function markNotificationsAsRead(recipientIds: string[]) {
  const session = await getSession();
  if (!session) return { message: "Belum login" };

  await prisma.notificationRecipient.updateMany({
    where: {
      id: { in: recipientIds },
      userId: session.userId,
      read: false,
    },
    data: { read: true, readAt: new Date() },
  });

  return { success: true };
}
