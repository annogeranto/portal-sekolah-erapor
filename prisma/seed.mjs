import { PrismaClient, Role, ScoreType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("admin123", 10);

  const admin = await prisma.user.create({
    data: { email: "admin@example.com", name: "Admin TU", password, role: Role.ADMIN },
  });

  const cls7a = await prisma.class.create({
    data: { name: "VII A", level: "VII", academicYear: "2026/2027" },
  });
  const cls8b = await prisma.class.create({
    data: { name: "VIII B", level: "VIII", academicYear: "2026/2027" },
  });

  const bhsIndo = await prisma.subject.create({ data: { code: "BIN", name: "Bahasa Indonesia" } });
  const mtk = await prisma.subject.create({ data: { code: "MTK", name: "Matematika" } });
  const ipa = await prisma.subject.create({ data: { code: "IPA", name: "IPA" } });

  const teacher1User = await prisma.user.create({
    data: { email: "guru@example.com", name: "Pak Guru", password, role: Role.TEACHER },
  });
  const teacher1 = await prisma.teacher.create({ data: { userId: teacher1User.id } });

  const teacher2User = await prisma.user.create({
    data: { email: "guru2@example.com", name: "Bu Guru", password, role: Role.TEACHER },
  });
  const teacher2 = await prisma.teacher.create({ data: { userId: teacher2User.id } });

  const cs1 = await prisma.classSubject.create({
    data: { classId: cls7a.id, subjectId: bhsIndo.id, teacherId: teacher1.id, kkm: 70, weightDaily: 60, weightSum: 40 },
  });
  const cs2 = await prisma.classSubject.create({
    data: { classId: cls7a.id, subjectId: mtk.id, teacherId: teacher2.id, kkm: 70, weightDaily: 50, weightSum: 50 },
  });
  const cs3 = await prisma.classSubject.create({
    data: { classId: cls8b.id, subjectId: ipa.id, teacherId: teacher2.id, kkm: 70, weightDaily: 60, weightSum: 40 },
  });

  const studentsData = [
    { name: "Andi Wijaya", nisn: "1234567890", email: "andi@example.com" },
    { name: "Budi Santoso", nisn: "1234567891", email: "budi@example.com" },
    { name: "Citra Lestari", nisn: "1234567892", email: "citra@example.com" },
  ];

  const students = [];
  for (const s of studentsData) {
    const u = await prisma.user.create({
      data: { email: s.email, name: s.name, password, role: Role.STUDENT },
    });
    const student = await prisma.student.create({
      data: { userId: u.id, nisn: s.nisn, classId: cls7a.id },
    });
    students.push(student);
  }

  const s4User = await prisma.user.create({
    data: { email: "dewi@example.com", name: "Dewi Rahayu", password, role: Role.STUDENT },
  });
  const s4 = await prisma.student.create({
    data: { userId: s4User.id, nisn: "1234567893", classId: cls8b.id },
  });

  await prisma.score.createMany({
    data: [
      { studentId: students[0].id, classSubjectId: cs1.id, type: ScoreType.HARIAN, value: 85, weight: 100 },
      { studentId: students[0].id, classSubjectId: cs1.id, type: ScoreType.SUMATIF, value: 88, weight: 100 },
      { studentId: students[1].id, classSubjectId: cs1.id, type: ScoreType.HARIAN, value: 72, weight: 100 },
      { studentId: students[1].id, classSubjectId: cs1.id, type: ScoreType.SUMATIF, value: 75, weight: 100 },
      { studentId: students[2].id, classSubjectId: cs2.id, type: ScoreType.HARIAN, value: 90, weight: 100 },
      { studentId: students[2].id, classSubjectId: cs2.id, type: ScoreType.SUMATIF, value: 92, weight: 100 },
      { studentId: s4.id, classSubjectId: cs3.id, type: ScoreType.HARIAN, value: 78, weight: 100 },
      { studentId: s4.id, classSubjectId: cs3.id, type: ScoreType.SUMATIF, value: 80, weight: 100 },
    ],
  });

  const parentUser = await prisma.user.create({
    data: { email: "ortu@example.com", name: "Ibu Andi", password, role: Role.PARENT },
  });
  const parent = await prisma.parent.create({ data: { userId: parentUser.id } });
  await prisma.parentStudent.create({
    data: { parentId: parent.id, studentId: students[0].id },
  });

  const exam = await prisma.exam.create({
    data: {
      title: "Ujian Bahasa Indonesia",
      classSubjectId: cs1.id,
      durationMinutes: 10,
      instructions: "Pilih jawaban yang paling tepat.",
      maxAttempts: 1,
    },
  });

  await prisma.question.createMany({
    data: [
      {
        examId: exam.id,
        text: "Apa ibu kota Indonesia?",
        options: JSON.stringify(["A. Jakarta", "B. Bandung", "C. Surabaya", "D. Medan"]),
        correctAnswer: "A. Jakarta",
        weight: 50,
        order: 0,
      },
      {
        examId: exam.id,
        text: 'Siapa penulis "Ibu Kota"?',
        options: JSON.stringify(["A. Chairil Anwar", "B. WR Supratman", "C. Mohammad Hatta", "D. Adam Malik"]),
        correctAnswer: "A. Chairil Anwar",
        weight: 50,
        order: 1,
      },
    ],
  });

  console.log("Seeded:", { admin: admin.email, teacher: teacher1User.email, students: studentsData.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
