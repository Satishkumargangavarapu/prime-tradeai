import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { validate } from "../../middlewares/validate.js";
import * as taskController from "./task.controller.js";
import {
  createTaskSchema,
  taskIdSchema,
  taskListQuerySchema,
  updateTaskSchema,
} from "./task.schemas.js";

export const taskRouter = Router();

taskRouter.use(authenticate);

taskRouter.get("/", validate({ query: taskListQuerySchema }), asyncHandler(taskController.listTasks));
taskRouter.post("/", validate({ body: createTaskSchema }), asyncHandler(taskController.createTask));
taskRouter.get(
  "/:taskId",
  validate({ params: taskIdSchema }),
  asyncHandler(taskController.getTask),
);
taskRouter.patch(
  "/:taskId",
  validate({ params: taskIdSchema, body: updateTaskSchema }),
  asyncHandler(taskController.updateTask),
);
taskRouter.delete(
  "/:taskId",
  validate({ params: taskIdSchema }),
  asyncHandler(taskController.deleteTask),
);
