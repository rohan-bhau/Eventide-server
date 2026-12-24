import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type {
  CreateEventInput,
  EventIdParam,
  ListEventsQuery,
} from "./event.schema";
import {
  createEvent,
  getEventByIdOrSlug,
  listPublishedEvents,
} from "./event.service";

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

export async function listEventsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const query = res.locals.query as ListEventsQuery;
  const { events, meta } = await listPublishedEvents(query);

  return sendResponse(res, 200, "Events fetched successfully", { events }, meta);
}

export async function getEventController(
  _req: Request,
  res: Response
): Promise<Response> {
  const { id } = res.locals.params as EventIdParam;
  const event = await getEventByIdOrSlug(id);

  return sendResponse(res, 200, "Event fetched successfully", { event });
}
