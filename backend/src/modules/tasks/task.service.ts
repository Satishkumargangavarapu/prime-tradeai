import { prisma } from "../../lib/prisma.js";
import type { AuthenticatedUser } from "../../shared/types.js";
import { ApiError } from "../../utils/api-error.js";

type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

type TaskListQuery = {
  page: number;
  limit: number;
  status?: TaskStatus;
  search?: string;
};

type TaskMutationInput = {
  title?: string;
  description?: string;
  status?: TaskStatus;
  dueDate?: Date;
};

const taskInclude = {
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} as const;

const buildTaskFilter = (user: AuthenticatedUser, query?: TaskListQuery) => {
  const where: {
    ownerId?: string;
    status?: TaskStatus;
    OR?: Array<{
      title?: { contains: string; mode: "insensitive" };
      description?: { contains: string; mode: "insensitive" };
    }>;
  } = {};

  if (user.role !== "ADMIN") {
    where.ownerId = user.id;
  }

  if (query?.status) {
    where.status = query.status;
  }

  if (query?.search) {
    where.OR = [
      { title: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
    ];
  }

  return where;
};

export const listTasks = async (user: AuthenticatedUser, query: TaskListQuery) => {
  const where = buildTaskFilter(user, query);
  const skip = (query.page - 1) * query.limit;

  const [tasks, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    data: tasks,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
};

export const createTask = async (user: AuthenticatedUser, input: Required<Pick<TaskMutationInput, "title">> & TaskMutationInput) =>
  prisma.task.create({
    data: {
      title: input.title,
      description: input.description,
      status: input.status,
      dueDate: input.dueDate,
      ownerId: user.id,
    },
    include: taskInclude,
  });

const getAccessibleTask = async (user: AuthenticatedUser, taskId: string) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: taskInclude,
  });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (user.role !== "ADMIN" && task.ownerId !== user.id) {
    throw new ApiError(404, "Task not found");
  }

  return task;
};

export const getTask = async (user: AuthenticatedUser, taskId: string) => getAccessibleTask(user, taskId);

export const updateTask = async (user: AuthenticatedUser, taskId: string, input: TaskMutationInput) => {
  await getAccessibleTask(user, taskId);

  return prisma.task.update({
    where: { id: taskId },
    data: input,
    include: taskInclude,
  });
};

export const deleteTask = async (user: AuthenticatedUser, taskId: string) => {
  await getAccessibleTask(user, taskId);

  await prisma.task.delete({
    where: { id: taskId },
  });

  return {
    message: "Task deleted successfully",
  };
};
