import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";

const isPrismaDuplicateError = (error: unknown): error is { code: string } =>
  typeof error === "object" && error !== null && "code" in error;

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ApiError) {
    return response.status(error.statusCode).json({
      message: error.message,
      details: error.details,
    });
  }

  if (error instanceof ZodError) {
    return response.status(400).json({
      message: "Validation failed",
      details: error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`),
    });
  }

  if (isPrismaDuplicateError(error) && error.code === "P2002") {
    return response.status(409).json({
      message: "A record with this value already exists",
    });
  }

  const message = error instanceof Error ? error.message : "Something went wrong";

  if (env.NODE_ENV !== "production") {
    console.error(error);
  }

  return response.status(500).json({
    message,
  });
};
