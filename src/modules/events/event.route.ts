import { Router } from "express";
import { authenticate, verifyOrganizer } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate";
import {
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  listMyEventsController,
  updateEventController,
} from "./event.controller";
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from "./event.schema";

const eventRouter = Router();

eventRouter.get(
  "/",
  validate({ query: listEventsQuerySchema }),
  listEventsController
);

// Must stay before "/:id" so Express does not treat "mine" as an event ID.
eventRouter.get("/mine", authenticate, verifyOrganizer, listMyEventsController);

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

eventRouter.patch(
  "/:id",
  authenticate,
  verifyOrganizer,
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  updateEventController
);

eventRouter.delete(
  "/:id",
  authenticate,
  verifyOrganizer,
  validate({ params: eventIdParamSchema }),
  deleteEventController
);

export { eventRouter };
