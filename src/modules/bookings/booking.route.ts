import { Router } from "express";
import { authenticate, verifyOrganizer } from "../../middleware/auth.middleware";
import { paymentRateLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import {
  createCheckoutController,
  deleteBookingController,
  getBookingController,
  listEventBookingsController,
  listMyBookingsController,
  updateBookingNoteController,
  updateBookingStatusController,
} from "./booking.controller";
import {
  bookingIdParamSchema,
  createCheckoutSchema,
  eventBookingsParamSchema,
  updateBookingNoteSchema,
  updateBookingStatusSchema,
} from "./booking.schema";

const bookingRouter = Router();

bookingRouter.post(
  "/checkout",
  authenticate,
  paymentRateLimiter,
  validate({ body: createCheckoutSchema }),
  createCheckoutController
);

bookingRouter.get("/mine", authenticate, listMyBookingsController);

bookingRouter.get(
  "/event/:eventId",
  authenticate,
  verifyOrganizer,
  validate({ params: eventBookingsParamSchema }),
  listEventBookingsController
);

bookingRouter.get(
  "/:id",
  authenticate,
  validate({ params: bookingIdParamSchema }),
  getBookingController
);

bookingRouter.patch(
  "/:id",
  authenticate,
  validate({ params: bookingIdParamSchema, body: updateBookingNoteSchema }),
  updateBookingNoteController
);

bookingRouter.patch(
  "/:id/status",
  authenticate,
  validate({ params: bookingIdParamSchema, body: updateBookingStatusSchema }),
  updateBookingStatusController
);

bookingRouter.delete(
  "/:id",
  authenticate,
  validate({ params: bookingIdParamSchema }),
  deleteBookingController
);

export { bookingRouter };
