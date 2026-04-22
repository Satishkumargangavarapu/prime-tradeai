import { z } from "zod";

const emptyToUndefined = (value: unknown) => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }

  return value;
};

const optionalString = (maxLength: number) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).max(maxLength).optional(),
  );

const optionalDate = z.preprocess((value) => {
  const normalized = emptyToUndefined(value);

  if (normalized === undefined) {
    return undefined;
  }

  if (normalized instanceof Date) {
    return normalized;
  }

  return new Date(String(normalized));
}, z.date().optional());

export const taskStatusValues = ["TODO", "IN_PROGRESS", "DONE"] as const;

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  description: optionalString(500),
  status: z.enum(taskStatusValues).default("TODO"),
  dueDate: optionalDate,
});

export const updateTaskSchema = createTaskSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided",
);

export const taskIdSchema = z.object({
  taskId: z.string().trim().min(1, "Task id is required"),
});

export const taskListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.preprocess(emptyToUndefined, z.enum(taskStatusValues).optional()),
  search: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).max(100).optional(),
  ),
});
