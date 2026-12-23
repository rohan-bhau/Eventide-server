import { Router } from "express";
import { authRateLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { registerController } from "./auth.controller";
import { registerSchema } from "./auth.schema";

const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validate({ body: registerSchema }),
  registerController
);

export { authRouter };
