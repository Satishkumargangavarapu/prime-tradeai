import { prisma } from "../../lib/prisma.js";

export const listUsers = async () =>
  prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: {
        select: {
          tasks: true,
        },
      },
    },
  });
