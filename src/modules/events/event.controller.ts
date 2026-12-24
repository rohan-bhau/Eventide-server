import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type {
  CreateEventInput,
  EventIdParam,
  ListEventsQuery,
  UpdateEventInput,
} from "./event.schema";
import {
  createEvent,
  deleteEvent,
  getEventByIdOrSlug,
  listOrganizerEvents,
  listPublishedEvents,
  updateEvent,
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

export async function listMyEventsController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const events = await listOrganizerEvents(req.user.id);

  return sendResponse(res, 200, "Organizer events fetched", { events });
}

export async function getEventController(
  _req: Request,
  res: Response
): Promise<Response> {
  const { id } = res.locals.params as EventIdParam;
  const event = await getEventByIdOrSlug(id);

  return sendResponse(res, 200, "Event fetched successfully", { event });
}

export async function updateEventController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const { id } = res.locals.params as EventIdParam;
  const event = await updateEvent(
    id,
    { id: req.user.id, role: req.user.role },
    req.body as UpdateEventInput
  );

  return sendResponse(res, 200, "Event updated successfully", { event });
}

export async function deleteEventController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const { id } = res.locals.params as EventIdParam;
  await deleteEvent(id, { id: req.user.id, role: req.user.role });

  return sendResponse(res, 200, "Event deleted successfully", null);
}
