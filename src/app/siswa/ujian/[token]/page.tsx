import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ExamTaker } from "./ExamTaker";

export default async function UjianTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const attempt = await prisma.examAttempt.findUnique({
    where: { token },
    include: {
      exam: {
        include: {
          questions: true,
          classSubject: { include: { class: true, subject: true } },
        },
      },
      student: { include: { user: true } },
      answers: true,
    },
  });

  if (
    !attempt ||
    attempt.student.user.id !== session.userId ||
    attempt.status !== "STARTED"
  ) {
    redirect("/siswa/ujian");
  }

  return (
    <ExamTaker
      attempt={attempt}
      questionOrder={JSON.parse(attempt.questionOrder ?? "[]") as string[]}
      optionOrders={JSON.parse(attempt.optionOrders ?? "{}") as Record<string, string[]>}
      prefill={attempt.answers.reduce(
        (acc, a) => {
          acc[a.questionId] = a.selectedOption;
          return acc;
        },
        {} as Record<string, string>
      )}
    />
  );
}
