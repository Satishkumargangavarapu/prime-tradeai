import { Router } from "express";

import { adminRouter } from "../../modules/admin/admin.routes.js";
import { authRouter } from "../../modules/auth/auth.routes.js";
import { taskRouter } from "../../modules/tasks/task.routes.js";

export const v1Router = Router();

v1Router.get("/", (_request, response) => {
  response.json({
    message: "TradeAI Assignment API v1",
  });
});

v1Router.use("/auth", authRouter);
v1Router.use("/tasks", taskRouter);
v1Router.use("/admin", adminRouter);
