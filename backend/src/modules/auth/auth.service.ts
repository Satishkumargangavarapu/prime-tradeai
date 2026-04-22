import bcrypt from "bcryptjs";

import { prisma } from "../../lib/prisma.js";
import type { AuthenticatedUser } from "../../shared/types.js";
import { ApiError } from "../../utils/api-error.js";
import { signAccessToken } from "../../utils/jwt.js";

type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

type LoginInput = {
  email: string;
  password: string;
};

type UserRecord = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt: Date;
};

const toSafeUser = (user: UserRecord) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const toTokenUser = (user: UserRecord): AuthenticatedUser => ({
  id: user.id,
  email: user.email,
  role: user.role,
});

const buildAuthResponse = (user: UserRecord, message: string) => ({
  message,
  token: signAccessToken(toTokenUser(user)),
  user: toSafeUser(user),
});

export const register = async ({ name, email, password }: RegisterInput) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ApiError(409, "A user with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
  });

  return buildAuthResponse(user, "Registration successful");
};

export const login = async ({ email, password }: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  return buildAuthResponse(user, "Login successful");
};

export const getProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return toSafeUser(user);
};
