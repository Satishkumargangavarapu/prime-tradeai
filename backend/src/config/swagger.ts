import type { Express } from "express";
import swaggerUi from "swagger-ui-express";

const apiSpec = {
  openapi: "3.0.3",
  info: {
    title: "TradeAI Assignment API",
    version: "1.0.0",
    description:
      "REST API for authentication, role-based access control, and task management.",
  },
  servers: [
    {
      url: "http://localhost:4000",
      description: "Local development server",
    },
  ],
  tags: [
    { name: "Health" },
    { name: "Auth" },
    { name: "Tasks" },
    { name: "Admin" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      RegisterInput: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: { type: "string", example: "Aarav Patel" },
          email: { type: "string", format: "email", example: "aarav@example.com" },
          password: { type: "string", format: "password", example: "StrongPass@123" },
        },
      },
      LoginInput: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "aarav@example.com" },
          password: { type: "string", format: "password", example: "StrongPass@123" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", example: "cm123example" },
          name: { type: "string", example: "Aarav Patel" },
          email: { type: "string", format: "email", example: "aarav@example.com" },
          role: { type: "string", enum: ["USER", "ADMIN"], example: "USER" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      Task: {
        type: "object",
        properties: {
          id: { type: "string", example: "cm456example" },
          title: { type: "string", example: "Ship backend assignment" },
          description: {
            type: "string",
            nullable: true,
            example: "Finish auth, tasks CRUD, and docs",
          },
          status: { type: "string", enum: ["TODO", "IN_PROGRESS", "DONE"] },
          dueDate: { type: "string", format: "date-time", nullable: true },
          ownerId: { type: "string", example: "cm123example" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          owner: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              email: { type: "string", format: "email" },
            },
          },
        },
      },
      TaskInput: {
        type: "object",
        required: ["title"],
        properties: {
          title: { type: "string", example: "Write README" },
          description: { type: "string", example: "Add setup steps and architecture notes" },
          status: { type: "string", enum: ["TODO", "IN_PROGRESS", "DONE"] },
          dueDate: { type: "string", format: "date-time", nullable: true },
        },
      },
      TaskListResponse: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: { $ref: "#/components/schemas/Task" },
          },
          meta: {
            type: "object",
            properties: {
              page: { type: "integer", example: 1 },
              limit: { type: "integer", example: 10 },
              total: { type: "integer", example: 3 },
              totalPages: { type: "integer", example: 1 },
            },
          },
        },
      },
      AuthResponse: {
        type: "object",
        properties: {
          message: { type: "string", example: "Authentication successful" },
          token: { type: "string" },
          user: { $ref: "#/components/schemas/User" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          message: { type: "string", example: "Validation failed" },
          details: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        responses: {
          200: {
            description: "Service is healthy",
          },
        },
      },
    },
    "/api/v1/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterInput" },
            },
          },
        },
        responses: {
          201: {
            description: "User registered",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          409: {
            description: "Email already exists",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/v1/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login with email and password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Login successful",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          401: {
            description: "Invalid credentials",
          },
        },
      },
    },
    "/api/v1/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get the authenticated user",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Authenticated user profile",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
              },
            },
          },
          401: {
            description: "Unauthorized",
          },
        },
      },
    },
    "/api/v1/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "List tasks for the current user or all tasks for admins",
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: "query", name: "page", schema: { type: "integer", default: 1 } },
          { in: "query", name: "limit", schema: { type: "integer", default: 10 } },
          {
            in: "query",
            name: "status",
            schema: { type: "string", enum: ["TODO", "IN_PROGRESS", "DONE"] },
          },
          { in: "query", name: "search", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "Paginated task list",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TaskListResponse" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Tasks"],
        summary: "Create a task",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/TaskInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Task created",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
        },
      },
    },
    "/api/v1/tasks/{taskId}": {
      get: {
        tags: ["Tasks"],
        summary: "Get a single task",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "taskId", required: true, schema: { type: "string" } }],
        responses: {
          200: {
            description: "Task found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          404: {
            description: "Task not found",
          },
        },
      },
      patch: {
        tags: ["Tasks"],
        summary: "Update a task",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "taskId", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/TaskInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Task updated",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Tasks"],
        summary: "Delete a task",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "taskId", required: true, schema: { type: "string" } }],
        responses: {
          200: {
            description: "Task deleted",
          },
        },
      },
    },
    "/api/v1/admin/users": {
      get: {
        tags: ["Admin"],
        summary: "List all users",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "User list for admins",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/User" },
                },
              },
            },
          },
          403: {
            description: "Forbidden",
          },
        },
      },
    },
  },
};

export const setupSwagger = (app: Express) => {
  app.get("/api/openapi.json", (_request, response) => {
    response.json(apiSpec);
  });

  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(apiSpec, { explorer: true }));
};
