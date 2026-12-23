import { Router } from "express";
import { authenticate, verifyOrganizer } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate";
import { createEventController } from "./event.controller";
import { createEventSchema } from "./event.schema";

const eventRouter = Router();

eventRouter.post(
  "/",
  authenticate,
  verifyOrganizer,
  validate({ body: createEventSchema }),
  createEventController
);

export { eventRouter };
