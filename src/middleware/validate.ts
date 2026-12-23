import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (schemas.body) {
      req.body = schemas.body.parse(req.body ?? {});
    }

    if (schemas.query) {
      // Express 5 defines req.query as a read-only getter, so store parsed query on res.locals.
      res.locals.query = schemas.query.parse(req.query);
    }

    if (schemas.params) {
      res.locals.params = schemas.params.parse(req.params);
    }

    next();
  };
}
