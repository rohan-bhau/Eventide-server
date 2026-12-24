import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { paymentRateLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { verifySessionController } from "./payment.controller";
import { verifySessionSchema } from "./payment.schema";

const paymentRouter = Router();

paymentRouter.post(
  "/verify-session",
  authenticate,
  paymentRateLimiter,
  validate({ body: verifySessionSchema }),
  verifySessionController
);

export { paymentRouter };
