import type { CookieOptions, Response } from "express";
import { env } from "../config/env";

export const AUTH_COOKIE_NAME = "eventide_token";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getBaseCookieOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());
}
