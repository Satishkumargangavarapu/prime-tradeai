import type { RequestHandler } from "express";
import type { ZodType } from "zod";

type Schemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

export const validate = (schemas: Schemas): RequestHandler => (request, _response, next) => {
  try {
    if (schemas.body) {
      request.body = schemas.body.parse(request.body) as typeof request.body;
    }

    if (schemas.params) {
      request.params = schemas.params.parse(request.params) as typeof request.params;
    }

    if (schemas.query) {
      request.query = schemas.query.parse(request.query) as typeof request.query;
    }

    next();
  } catch (error) {
    next(error);
  }
};
