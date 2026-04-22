import type { RequestHandler } from "express";

import * as adminService from "./admin.service.js";

export const listUsers: RequestHandler = async (_request, response) => {
  const users = await adminService.listUsers();
  response.status(200).json(users);
};
