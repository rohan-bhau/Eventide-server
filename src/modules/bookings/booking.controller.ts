import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type { CreateCheckoutInput } from "./booking.schema";
import { createCheckoutBooking } from "./booking.service";

export async function createCheckoutController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const result = await createCheckoutBooking(
    { id: req.user.id, email: req.user.email },
    req.body as CreateCheckoutInput
  );

  return sendResponse(
    res,
    201,
    result.isFree
      ? "Free seats reserved successfully"
      : "Checkout session created",
    result
  );
}
