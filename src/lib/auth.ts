import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { Role, Prisma } from "@prisma/client";

type UserWithStudent = Prisma.UserGetPayload<{
  include: { student: { include: { class: true } } };
}>;

type UserWithTeacher = Prisma.UserGetPayload<{
  include: {
    teacher: { include: { classSubjects: { include: { class: true; subject: true } } } };
  };
}>;

type UserWithParent = Prisma.UserGetPayload<{
  include: {
    parent: {
      include: {
        children: {
          include: {
            student: { include: { user: true; class: true } };
          };
        };
      };
    };
  };
}>;

type UserWithStudentLoaded = UserWithStudent & { student: NonNullable<UserWithStudent["student"]> };
type UserWithTeacherLoaded = UserWithTeacher & { teacher: NonNullable<UserWithTeacher["teacher"]> };
type UserWithParentLoaded = UserWithParent & { parent: NonNullable<UserWithParent["parent"]> };

export type CurrentUser =
  | UserWithStudentLoaded
  | UserWithTeacherLoaded
  | UserWithParentLoaded;

export function isStudent(user: CurrentUser): user is UserWithStudentLoaded {
  return "student" in user && user.student != null;
}

export function isTeacher(user: CurrentUser): user is UserWithTeacherLoaded {
  return "teacher" in user && user.teacher != null;
}

export function isParent(user: CurrentUser): user is UserWithParentLoaded {
  return "parent" in user && user.parent != null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) return null;

  switch (session.role) {
    case Role.STUDENT:
      return prisma.user.findUnique({
        where: { id: session.userId },
        include: { student: { include: { class: true } } },
      }) as Promise<UserWithStudentLoaded | null>;

    case Role.TEACHER:
      return prisma.user.findUnique({
        where: { id: session.userId },
        include: {
          teacher: {
            include: { classSubjects: { include: { class: true, subject: true } } },
          },
        },
      }) as Promise<UserWithTeacherLoaded | null>;

    case Role.PARENT:
      return prisma.user.findUnique({
        where: { id: session.userId },
        include: {
          parent: {
            include: {
              children: {
                include: {
                  student: { include: { user: true, class: true } },
                },
              },
            },
          },
        },
      }) as Promise<UserWithParentLoaded | null>;

    default:
      return prisma.user.findUnique({
        where: { id: session.userId },
      }) as Promise<CurrentUser | null>;
  }
}

export function hasRole(roles: Role[], userRole: Role) {
  return roles.includes(userRole);
}
