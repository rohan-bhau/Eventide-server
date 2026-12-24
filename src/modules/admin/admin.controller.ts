import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type {
  ListAdminEventsQuery,
  ListAdminPaymentsQuery,
  ListAdminUsersQuery,
  UpdateUserBlockInput,
  UpdateUserRoleInput,
  UserIdParam,
} from "./admin.schema";
import {
  listAdminEvents,
  listAdminPayments,
  listAdminUsers,
  updateUserBlockStatus,
  updateUserRole,
} from "./admin.service";

export async function listAdminUsersController(
  _req: Request,
  res: Response
): Promise<Response> {
  const query = res.locals.query as ListAdminUsersQuery;
  const { users, meta } = await listAdminUsers(query);
  return sendResponse(res, 200, "Users fetched successfully", { users }, meta);
}

export async function updateUserRoleController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { id } = res.locals.params as UserIdParam;
  const { role } = req.body as UpdateUserRoleInput;
  const user = await updateUserRole(id, req.user.id, role);

  return sendResponse(res, 200, "User role updated", { user });
}

export async function updateUserBlockController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { id } = res.locals.params as UserIdParam;
  const { isBlocked } = req.body as UpdateUserBlockInput;
  const user = await updateUserBlockStatus(id, req.user.id, isBlocked);

  return sendResponse(
    res,
    200,
    isBlocked ? "User blocked" : "User unblocked",
    { user }
  );
}

export async function listAdminPaymentsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const query = res.locals.query as ListAdminPaymentsQuery;
  const { payments, summary, meta } = await listAdminPayments(query);

  return sendResponse(
    res,
    200,
    "Payments fetched successfully",
    { payments, summary },
    meta
  );
}

export async function listAdminEventsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const query = res.locals.query as ListAdminEventsQuery;
  const { events, meta } = await listAdminEvents(query);

  return sendResponse(res, 200, "Events fetched successfully", { events }, meta);
}
