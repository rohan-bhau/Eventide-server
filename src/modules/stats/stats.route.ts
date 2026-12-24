import { Router } from "express";
import {
  authenticate,
  verifyAdmin,
  verifyOrganizer,
} from "../../middleware/auth.middleware";
import {
  adminStatsController,
  attendeeStatsController,
  organizerStatsController,
} from "./stats.controller";

const statsRouter = Router();

statsRouter.get("/attendee", authenticate, attendeeStatsController);
statsRouter.get(
  "/organizer",
  authenticate,
  verifyOrganizer,
  organizerStatsController
);
statsRouter.get("/admin", authenticate, verifyAdmin, adminStatsController);

export { statsRouter };
