import type { RequestHandler } from "express";

import * as taskService from "./task.service.js";

export const listTasks: RequestHandler = async (request, response) => {
  const result = await taskService.listTasks(request.user!, request.query as never);
  response.status(200).json(result);
};

export const createTask: RequestHandler = async (request, response) => {
  const task = await taskService.createTask(request.user!, request.body);
  response.status(201).json(task);
};

export const getTask: RequestHandler = async (request, response) => {
  const task = await taskService.getTask(request.user!, String(request.params.taskId));
  response.status(200).json(task);
};

export const updateTask: RequestHandler = async (request, response) => {
  const task = await taskService.updateTask(
    request.user!,
    String(request.params.taskId),
    request.body,
  );
  response.status(200).json(task);
};

export const deleteTask: RequestHandler = async (request, response) => {
  const result = await taskService.deleteTask(request.user!, String(request.params.taskId));
  response.status(200).json(result);
};
