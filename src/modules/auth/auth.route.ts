import { Router } from "express";
import { authRateLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { loginController, registerController } from "./auth.controller";
import { loginSchema, registerSchema } from "./auth.schema";

const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validate({ body: registerSchema }),
  registerController
);

authRouter.post(
  "/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  loginController
);

export { authRouter };
