import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
    },
    task: {
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(async (operations: Array<Promise<unknown>>) => Promise.all(operations)),
  },
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: mockPrisma,
}));

import { ApiError } from "../src/utils/api-error.js";
import * as taskService from "../src/modules/tasks/task.service.js";

const resetPrismaMock = () => {
  Object.values(mockPrisma.user).forEach((fn) => fn.mockReset());
  Object.values(mockPrisma.task).forEach((fn) => fn.mockReset());
  mockPrisma.$transaction.mockReset();
  mockPrisma.$transaction.mockImplementation(async (operations: Array<Promise<unknown>>) =>
    Promise.all(operations),
  );
};

describe("task.service", () => {
  beforeEach(() => {
    resetPrismaMock();
  });

  it("scopes task listing to the authenticated user when role is USER", async () => {
    const user = {
      id: "user-1",
      email: "user@example.com",
      role: "USER" as const,
    };

    mockPrisma.task.findMany.mockResolvedValue([
      {
        id: "task-1",
        title: "Finish assignment",
      },
    ]);
    mockPrisma.task.count.mockResolvedValue(1);

    const result = await taskService.listTasks(user, {
      page: 2,
      limit: 5,
      status: "TODO",
      search: "assignment",
    });

    expect(mockPrisma.task.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          ownerId: "user-1",
          status: "TODO",
        }),
        skip: 5,
        take: 5,
      }),
    );
    expect(result.meta).toEqual({
      page: 2,
      limit: 5,
      total: 1,
      totalPages: 1,
    });
  });

  it("does not scope task listing by owner for admins", async () => {
    const admin = {
      id: "admin-1",
      email: "admin@example.com",
      role: "ADMIN" as const,
    };

    mockPrisma.task.findMany.mockResolvedValue([]);
    mockPrisma.task.count.mockResolvedValue(0);

    await taskService.listTasks(admin, {
      page: 1,
      limit: 10,
    });

    const call = mockPrisma.task.findMany.mock.calls[0][0];
    expect(call.where.ownerId).toBeUndefined();
  });

  it("hides foreign tasks from normal users", async () => {
    mockPrisma.task.findUnique.mockResolvedValue({
      id: "task-foreign",
      ownerId: "user-2",
      owner: {
        id: "user-2",
        name: "Other User",
        email: "other@example.com",
      },
    });

    await expect(
      taskService.getTask(
        {
          id: "user-1",
          email: "user@example.com",
          role: "USER",
        },
        "task-foreign",
      ),
    ).rejects.toMatchObject<ApiError>({
      statusCode: 404,
      message: "Task not found",
    });
  });

  it("allows admins to update tasks they do not own", async () => {
    mockPrisma.task.findUnique.mockResolvedValue({
      id: "task-1",
      ownerId: "user-2",
      owner: {
        id: "user-2",
        name: "Other User",
        email: "other@example.com",
      },
    });
    mockPrisma.task.update.mockResolvedValue({
      id: "task-1",
      title: "Updated task",
      status: "DONE",
    });

    const result = await taskService.updateTask(
      {
        id: "admin-1",
        email: "admin@example.com",
        role: "ADMIN",
      },
      "task-1",
      { title: "Updated task", status: "DONE" },
    );

    expect(mockPrisma.task.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "task-1" },
        data: { title: "Updated task", status: "DONE" },
      }),
    );
    expect(result).toEqual({
      id: "task-1",
      title: "Updated task",
      status: "DONE",
    });
  });

  it("throws a 404 when deleting a task that does not exist", async () => {
    mockPrisma.task.findUnique.mockResolvedValue(null);

    await expect(
      taskService.deleteTask(
        {
          id: "user-1",
          email: "user@example.com",
          role: "USER",
        },
        "missing-task",
      ),
    ).rejects.toMatchObject<ApiError>({
      statusCode: 404,
      message: "Task not found",
    });
  });
});
