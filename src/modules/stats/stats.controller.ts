import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import {
  getAdminStats,
  getAttendeeStats,
  getOrganizerStats,
} from "./stats.service";

export async function attendeeStatsController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");
  const stats = await getAttendeeStats(req.user.id);
  return sendResponse(res, 200, "Attendee stats fetched", { stats });
}

export async function organizerStatsController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");
  const stats = await getOrganizerStats(req.user.id);
  return sendResponse(res, 200, "Organizer stats fetched", { stats });
}

export async function adminStatsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const stats = await getAdminStats();
  return sendResponse(res, 200, "Admin stats fetched", { stats });
}
