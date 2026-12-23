import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { setAuthCookie } from "../../utils/cookie";
import type { LoginInput, RegisterInput } from "./auth.schema";
import { loginUser, registerUser } from "./auth.service";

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
