import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type { CreateEventInput } from "./event.schema";
import { createEvent } from "./event.service";

export async function createEventController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const event = await createEvent(req.user.id, req.body as CreateEventInput);

  return sendResponse(res, 201, "Event created successfully", { event });
}
