import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { setAuthCookie } from "../../utils/cookie";
import type { RegisterInput } from "./auth.schema";
import { registerUser } from "./auth.service";

export async function registerController(
  req: Request,
  res: Response
): Promise<Response> {
  const { user, token } = await registerUser(req.body as RegisterInput);
  setAuthCookie(res, token);

  return sendResponse(res, 201, "Account created successfully", { user });
}
