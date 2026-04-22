import type { RequestHandler } from "express";

import * as authService from "./auth.service.js";

export const register: RequestHandler = async (request, response) => {
  const result = await authService.register(request.body);
  response.status(201).json(result);
};

export const login: RequestHandler = async (request, response) => {
  const result = await authService.login(request.body);
  response.status(200).json(result);
};

export const me: RequestHandler = async (request, response) => {
  const profile = await authService.getProfile(request.user!.id);
  response.status(200).json(profile);
};
