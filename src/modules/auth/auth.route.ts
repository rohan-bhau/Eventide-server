import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { authRateLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import {
  getMeController,
  googleLoginController,
  loginController,
  logoutController,
  registerController,
} from "./auth.controller";
import { googleLoginSchema, loginSchema, registerSchema } from "./auth.schema";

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

authRouter.post(
  "/google",
  authRateLimiter,
  validate({ body: googleLoginSchema }),
  googleLoginController
);

authRouter.get("/me", authenticate, getMeController);
authRouter.post("/logout", logoutController);

export { authRouter };
