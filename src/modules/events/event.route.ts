import { Router } from "express";
import { authenticate, verifyOrganizer } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate";
import {
  createEventController,
  getEventController,
  listEventsController,
} from "./event.controller";
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
} from "./event.schema";

const eventRouter = Router();

eventRouter.get(
  "/",
  validate({ query: listEventsQuerySchema }),
  listEventsController
);

eventRouter.get(
  "/:id",
  validate({ params: eventIdParamSchema }),
  getEventController
);

eventRouter.post(
  "/",
  authenticate,
  verifyOrganizer,
  validate({ body: createEventSchema }),
  createEventController
);

export { eventRouter };
