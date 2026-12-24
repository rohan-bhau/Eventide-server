import { z } from "zod";

function emptyToUndefined(value: unknown): unknown {
  return value === "" ? undefined : value;
}

export const listAdminUsersQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  role: z.preprocess(
    emptyToUndefined,
    z.enum(["ATTENDEE", "ORGANIZER", "ADMIN"]).optional()
  ),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(50).default(15)
  ),
});

export const userIdParamSchema = z.object({
  id: z.string().trim().min(1, "User ID is required"),
});

export const updateUserRoleSchema = z.strictObject({
  role: z.enum(["ATTENDEE", "ORGANIZER", "ADMIN"]),
});

export const updateUserBlockSchema = z.strictObject({
  isBlocked: z.boolean(),
});

export const listAdminPaymentsQuerySchema = z.object({
  paymentStatus: z.preprocess(
    emptyToUndefined,
    z.enum(["UNPAID", "PAID", "REFUNDED", "FAILED"]).optional()
  ),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(50).default(15)
  ),
});

export const listAdminEventsQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(50).default(15)
  ),
});

export type ListAdminUsersQuery = z.infer<typeof listAdminUsersQuerySchema>;
export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
export type UpdateUserBlockInput = z.infer<typeof updateUserBlockSchema>;
export type ListAdminPaymentsQuery = z.infer<typeof listAdminPaymentsQuerySchema>;
export type ListAdminEventsQuery = z.infer<typeof listAdminEventsQuerySchema>;
