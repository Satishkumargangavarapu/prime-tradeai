import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, signAccessTokenMock } = vi.hoisted(() => ({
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
  signAccessTokenMock: vi.fn(() => "signed-token"),
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: mockPrisma,
}));

vi.mock("../src/utils/jwt.js", () => ({
  signAccessToken: signAccessTokenMock,
}));

import { ApiError } from "../src/utils/api-error.js";
import * as authService from "../src/modules/auth/auth.service.js";

const resetPrismaMock = () => {
  Object.values(mockPrisma.user).forEach((fn) => fn.mockReset());
  Object.values(mockPrisma.task).forEach((fn) => fn.mockReset());
  mockPrisma.$transaction.mockReset();
  mockPrisma.$transaction.mockImplementation(async (operations: Array<Promise<unknown>>) =>
    Promise.all(operations),
  );
};

describe("auth.service", () => {
  beforeEach(() => {
    resetPrismaMock();
    signAccessTokenMock.mockClear();
  });

  it("registers a new user, hashes the password, and returns a token", async () => {
    const now = new Date("2026-04-22T00:00:00.000Z");

    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockImplementation(async ({ data }: { data: Record<string, string> }) => ({
      id: "user-1",
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: "USER",
      createdAt: now,
    }));

    const result = await authService.register({
      name: "Aarav Patel",
      email: "aarav@example.com",
      password: "StrongPass@123",
    });

    expect(result.token).toBe("signed-token");
    expect(result.user).toEqual({
      id: "user-1",
      name: "Aarav Patel",
      email: "aarav@example.com",
      role: "USER",
      createdAt: now,
    });

    const createCall = mockPrisma.user.create.mock.calls[0][0].data;
    expect(createCall.passwordHash).not.toBe("StrongPass@123");
    await expect(bcrypt.compare("StrongPass@123", createCall.passwordHash)).resolves.toBe(true);
  });

  it("rejects duplicate registration attempts", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "existing-user",
    });

    await expect(
      authService.register({
        name: "Existing User",
        email: "existing@example.com",
        password: "StrongPass@123",
      }),
    ).rejects.toMatchObject<ApiError>({
      statusCode: 409,
      message: "A user with this email already exists",
    });
  });

  it("rejects login when the password is invalid", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Demo User",
      email: "demo@example.com",
      passwordHash: await bcrypt.hash("CorrectPass@123", 12),
      role: "USER",
      createdAt: new Date("2026-04-22T00:00:00.000Z"),
    });

    await expect(
      authService.login({
        email: "demo@example.com",
        password: "WrongPass@123",
      }),
    ).rejects.toMatchObject<ApiError>({
      statusCode: 401,
      message: "Invalid email or password",
    });
  });

  it("throws when the requested profile does not exist", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(authService.getProfile("missing-user")).rejects.toMatchObject<ApiError>({
      statusCode: 404,
      message: "User not found",
    });
  });
});
