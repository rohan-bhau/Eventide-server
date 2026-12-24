import type {} from "./types/express";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { adminRouter } from "./modules/admin/admin.route";
import { authRouter } from "./modules/auth/auth.route";
import { bookingRouter } from "./modules/bookings/booking.route";
import { eventRouter } from "./modules/events/event.route";
import { stripeWebhookController } from "./modules/payments/payment.controller";
import { paymentRouter } from "./modules/payments/payment.route";
import { statsRouter } from "./modules/stats/stats.route";
import { uploadRouter } from "./modules/uploads/upload.route";
import { healthRouter } from "./routes/health.route";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );

  // Stripe webhook signature verification requires the untouched raw request body.
  app.post(
    "/api/v1/payments/webhook",
    express.raw({ type: "application/json" }),
    stripeWebhookController
  );

  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));
  app.use(cookieParser());

  app.get("/", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Eventide API is running",
    });
  });

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/uploads", uploadRouter);
  app.use("/api/v1/events", eventRouter);
  app.use("/api/v1/bookings", bookingRouter);
  app.use("/api/v1/payments", paymentRouter);
  app.use("/api/v1/admin", adminRouter);
  app.use("/api/v1/stats", statsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
