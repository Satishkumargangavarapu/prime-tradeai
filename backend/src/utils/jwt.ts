import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import type { AuthenticatedUser } from "../shared/types.js";

export const signAccessToken = (user: AuthenticatedUser) =>
  jwt.sign(user, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.JWT_SECRET) as AuthenticatedUser;
