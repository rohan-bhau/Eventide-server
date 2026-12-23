import type { Role } from "@prisma/client";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "./appError";

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

const VALID_ROLES: ReadonlySet<string> = new Set<Role>([
  "ATTENDEE",
  "ORGANIZER",
  "ADMIN",
]);

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };

  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload | string;

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.sub !== "string" ||
      typeof decoded.role !== "string" ||
      !VALID_ROLES.has(decoded.role)
    ) {
      throw new AppError(401, "Invalid authentication token");
    }

    return {
      sub: decoded.sub,
      role: decoded.role as Role,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(401, "Invalid or expired authentication token");
  }
}
