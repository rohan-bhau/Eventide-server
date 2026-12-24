import { Router } from "express";
import { authenticate, verifyAdmin } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate";
import {
  listAdminEventsController,
  listAdminPaymentsController,
  listAdminUsersController,
  updateUserBlockController,
  updateUserRoleController,
} from "./admin.controller";
import {
  listAdminEventsQuerySchema,
  listAdminPaymentsQuerySchema,
  listAdminUsersQuerySchema,
  updateUserBlockSchema,
  updateUserRoleSchema,
  userIdParamSchema,
} from "./admin.schema";

const adminRouter = Router();

adminRouter.use(authenticate, verifyAdmin);

adminRouter.get(
  "/users",
  validate({ query: listAdminUsersQuerySchema }),
  listAdminUsersController
);

adminRouter.patch(
  "/users/:id/role",
  validate({ params: userIdParamSchema, body: updateUserRoleSchema }),
  updateUserRoleController
);

adminRouter.patch(
  "/users/:id/block",
  validate({ params: userIdParamSchema, body: updateUserBlockSchema }),
  updateUserBlockController
);

adminRouter.get(
  "/payments",
  validate({ query: listAdminPaymentsQuerySchema }),
  listAdminPaymentsController
);

adminRouter.get(
  "/events",
  validate({ query: listAdminEventsQuerySchema }),
  listAdminEventsController
);

export { adminRouter };
