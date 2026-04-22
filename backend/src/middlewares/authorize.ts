import type { RequestHandler } from "express";

import type { AppRole } from "../shared/types.js";
import { ApiError } from "../utils/api-error.js";

export const authorize =
  (...roles: AppRole[]): RequestHandler =>
  (request, _response, next) => {
    if (!request.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!roles.includes(request.user.role)) {
      return next(new ApiError(403, "You do not have permission to access this resource"));
    }

    next();
  };
