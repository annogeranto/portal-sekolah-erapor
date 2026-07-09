import { z } from "zod";
import { Role } from "@prisma/client";

export const roleLabels: Record<Role, string> = {
  ADMIN: "Admin / TU",
  TEACHER: "Guru / Wali Kelas",
  STUDENT: "Siswa",
  PARENT: "Orang Tua",
};

export const LoginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const UserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.nativeEnum(Role),
});

export const StudentProfileSchema = z.object({
  nisn: z.string().min(5),
  classId: z.string().min(1),
});

export const TeacherProfileSchema = z.object({
  // no extra field for now
});

export const ClassSchema = z.object({
  name: z.string().min(1),
  level: z.string().optional(),
  academicYear: z.string().optional(),
});

export const SubjectSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
});

export const ClassSubjectSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  teacherId: z.string().optional(),
  kkm: z.coerce.number().min(0).max(100).optional(),
  weightDaily: z.coerce.number().min(0).max(100).default(50),
  weightSum: z.coerce.number().min(0).max(100).default(50),
});

export const ScoreSchema = z.object({
  studentId: z.string().min(1),
  classSubjectId: z.string().min(1),
  type: z.enum(["HARIAN", "SUMATIF"]),
  value: z.coerce.number().min(0).max(100),
  weight: z.coerce.number().min(0).max(100).default(100),
  description: z.string().optional(),
});

export const ExamSchema = z.object({
  title: z.string().min(1),
  classSubjectId: z.string().min(1),
  durationMinutes: z.coerce.number().min(1).default(60),
  instructions: z.string().optional(),
  maxAttempts: z.coerce.number().min(1).default(1),
});

export const QuestionSchema = z.object({
  examId: z.string().min(1),
  text: z.string().min(1),
  options: z.string().min(1),
  correctAnswer: z.string().optional(),
  weight: z.coerce.number().min(0).default(1),
  order: z.coerce.number().default(0),
});

export type FormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
      success?: boolean;
    }
  | undefined;
