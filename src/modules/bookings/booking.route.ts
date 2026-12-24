import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { paymentRateLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { createCheckoutController } from "./booking.controller";
import { createCheckoutSchema } from "./booking.schema";

const bookingRouter = Router();

bookingRouter.post(
  "/checkout",
  authenticate,
  paymentRateLimiter,
  validate({ body: createCheckoutSchema }),
  createCheckoutController
);

export { bookingRouter };
