import { Router, type Request, type Response } from "express";
import { env } from "../config/env";
import { sendResponse } from "../utils/apiResponse";

const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  sendResponse(res, 200, "Server is healthy", {
    status: "ok",
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export { healthRouter };
