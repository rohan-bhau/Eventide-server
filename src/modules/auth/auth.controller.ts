import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { clearAuthCookie, setAuthCookie } from "../../utils/cookie";
import type { GoogleLoginInput, LoginInput, RegisterInput } from "./auth.schema";
import { loginUser, loginWithGoogle, registerUser } from "./auth.service";

export async function registerController(
  req: Request,
  res: Response
): Promise<Response> {
  const { user, token } = await registerUser(req.body as RegisterInput);
  setAuthCookie(res, token);

  return sendResponse(res, 201, "Account created successfully", { user });
}

export async function loginController(
  req: Request,
  res: Response
): Promise<Response> {
  const { user, token } = await loginUser(req.body as LoginInput);
  setAuthCookie(res, token);

  return sendResponse(res, 200, "Logged in successfully", { user });
}

export async function googleLoginController(
  req: Request,
  res: Response
): Promise<Response> {
  const { user, token } = await loginWithGoogle(req.body as GoogleLoginInput);
  setAuthCookie(res, token);

  return sendResponse(res, 200, "Signed in with Google", { user });
}

export function getMeController(req: Request, res: Response): Response {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  return sendResponse(res, 200, "Authenticated user fetched", {
    user: req.user,
  });
}

export function logoutController(_req: Request, res: Response): Response {
  clearAuthCookie(res);
  return sendResponse(res, 200, "Logged out successfully", null);
}
