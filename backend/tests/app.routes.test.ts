import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, verifyAccessTokenMock, signAccessTokenMock } = vi.hoisted(() => ({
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
  verifyAccessTokenMock: vi.fn(),
  signAccessTokenMock: vi.fn(() => "route-token"),
}));

vi.mock("../src/lib/prisma.js", () => ({
  prisma: mockPrisma,
}));

vi.mock("../src/utils/jwt.js", () => ({
  verifyAccessToken: verifyAccessTokenMock,
  signAccessToken: signAccessTokenMock,
}));

import { app } from "../src/app.js";

const resetPrismaMock = () => {
  Object.values(mockPrisma.user).forEach((fn) => fn.mockReset());
  Object.values(mockPrisma.task).forEach((fn) => fn.mockReset());
  mockPrisma.$transaction.mockReset();
  mockPrisma.$transaction.mockImplementation(async (operations: Array<Promise<unknown>>) =>
    Promise.all(operations),
  );
};

describe("app routes", () => {
  beforeEach(() => {
    resetPrismaMock();
    verifyAccessTokenMock.mockReset();
    signAccessTokenMock.mockReset();
    signAccessTokenMock.mockReturnValue("route-token");
  });

  it("returns a healthy status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("serves the OpenAPI document", async () => {
    const response = await request(app).get("/api/openapi.json");

    expect(response.status).toBe(200);
    expect(response.body.info.title).toBe("TradeAI Assignment API");
  });

  it("rejects invalid registration payloads", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      name: "A",
      email: "invalid-email",
      password: "weak",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });

  it("registers a valid user", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockImplementation(async ({ data }: { data: Record<string, string> }) => ({
      id: "user-1",
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: "USER",
      createdAt: new Date("2026-04-22T00:00:00.000Z"),
    }));

    const response = await request(app).post("/api/v1/auth/register").send({
      name: "Demo User",
      email: "demo@example.com",
      password: "StrongPass@123",
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      message: "Registration successful",
      token: "route-token",
      user: {
        email: "demo@example.com",
        role: "USER",
      },
    });
  });

  it("rejects unauthenticated profile requests", async () => {
    const response = await request(app).get("/api/v1/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Missing or invalid authorization header");
  });

  it("rejects unauthorized admin access for non-admin users", async () => {
    verifyAccessTokenMock.mockReturnValue({
      id: "user-1",
      email: "user@example.com",
      role: "USER",
    });

    const response = await request(app)
      .get("/api/v1/admin/users")
      .set("Authorization", "Bearer user-token");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("You do not have permission to access this resource");
  });

  it("returns admin users for admin tokens", async () => {
    verifyAccessTokenMock.mockReturnValue({
      id: "admin-1",
      email: "admin@example.com",
      role: "ADMIN",
    });
    mockPrisma.user.findMany.mockResolvedValue([
      {
        id: "admin-1",
        name: "System Admin",
        email: "admin@example.com",
        role: "ADMIN",
        createdAt: new Date("2026-04-22T00:00:00.000Z"),
        _count: {
          tasks: 4,
        },
      },
    ]);

    const response = await request(app)
      .get("/api/v1/admin/users")
      .set("Authorization", "Bearer admin-token");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      email: "admin@example.com",
      role: "ADMIN",
    });
  });

  it("validates protected task creation payloads", async () => {
    verifyAccessTokenMock.mockReturnValue({
      id: "user-1",
      email: "user@example.com",
      role: "USER",
    });

    const response = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", "Bearer user-token")
      .send({
        title: "No",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });
});
