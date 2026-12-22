import { Router, type Request, type Response } from "express";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { sendResponse } from "../utils/apiResponse";

const healthRouter = Router();

healthRouter.get("/", async (_req: Request, res: Response) => {
  await prisma.$queryRaw`SELECT 1`;

  sendResponse(res, 200, "Server is healthy", {
    status: "ok",
    database: "connected",
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export { healthRouter };
