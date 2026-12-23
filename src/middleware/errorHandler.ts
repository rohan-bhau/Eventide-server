import type { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError, type FieldError } from "../utils/appError";

interface ErrorResponsePayload {
  success: false;
  message: string;
  errors?: FieldError[];
  stack?: string;
}

function isMalformedJsonError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: unknown }).status === 400
  );
}

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response<ErrorResponsePayload> {
  if (err instanceof AppError) {
    const payload: ErrorResponsePayload = {
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    };
    return res.status(err.statusCode).json(payload);
  }

  if (err instanceof ZodError) {
    const errors: FieldError[] = err.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  if (err instanceof MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File exceeds the 5MB size limit"
        : err.message;
    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (isMalformedJsonError(err)) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

  const stack = err instanceof Error ? err.stack : undefined;
  const serverMessage = err instanceof Error ? err.message : String(err);
  process.stderr.write(`[UnhandledError] ${serverMessage}\n${stack ?? ""}\n`);

  const payload: ErrorResponsePayload = {
    success: false,
    message: "Internal server error",
    ...(env.NODE_ENV === "development" && stack ? { stack } : {}),
  };

  return res.status(500).json(payload);
}
