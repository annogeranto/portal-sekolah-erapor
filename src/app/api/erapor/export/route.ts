import { getSession } from "@/lib/session";
import { buildEraporExport } from "@/lib/erapor";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Belum login" }, { status: 401 });
  }

  const url = new URL(request.url);
  const classSubjectId = url.searchParams.get("classSubjectId");
  if (!classSubjectId) {
    return Response.json({ error: "classSubjectId wajib diisi" }, { status: 400 });
  }

  if (session.role !== Role.ADMIN && session.role !== Role.TEACHER) {
    return Response.json({ error: "Tidak berwenang" }, { status: 403 });
  }

  if (session.role === Role.TEACHER) {
    const teacher = await prisma.teacher.findUnique({
      where: { userId: session.userId },
    });
    if (!teacher) {
      return Response.json({ error: "Tidak berwenang" }, { status: 403 });
    }
    const cs = await prisma.classSubject.findUnique({
      where: { id: classSubjectId },
      select: { teacherId: true },
    });
    if (!cs || cs.teacherId !== teacher.id) {
      return Response.json({ error: "Tidak berwenang" }, { status: 403 });
    }
  }

  const result = await buildEraporExport(classSubjectId);
  if (!result) {
    return Response.json({ error: "Pembelajaran tidak ditemukan" }, { status: 404 });
  }

  return new Response(result.buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(result.filename)}"`,
    },
  });
}
