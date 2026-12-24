import type {} from "../types/express";
import type { Role } from "@prisma/client";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { prisma } from "../config/prisma";
import { SAFE_USER_SELECT } from "../modules/auth/auth.service";
import { AppError } from "../utils/appError";
import { AUTH_COOKIE_NAME } from "../utils/cookie";
import { verifyAccessToken } from "../utils/jwt";

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;

  if (!token) {
    throw new AppError(401, "Authentication required");
  }

  const payload = verifyAccessToken(token);

  // Re-fetch user so role updates and admin blocks take effect immediately.
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    throw new AppError(401, "Account no longer exists");
  }

  if (user.isBlocked) {
    throw new AppError(
      403,
      "Your account has been blocked. Contact an administrator."
    );
  }

  req.user = user;
  next();
}

export function authorize(...allowedRoles: Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        403,
        "You do not have permission to access this resource"
      );
    }

    next();
  };
}

export const verifyAdmin: RequestHandler = authorize("ADMIN");
export const verifyOrganizer: RequestHandler = authorize("ORGANIZER", "ADMIN");
