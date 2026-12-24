import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type { VerifySessionInput } from "./payment.schema";
import {
  handleStripeWebhookEvent,
  verifyStripeSessionForUser,
} from "./payment.service";

export async function stripeWebhookController(
  req: Request,
  res: Response
): Promise<Response> {
  const signature = req.headers["stripe-signature"];
  const sigHeader = Array.isArray(signature) ? signature[0] : signature;

  await handleStripeWebhookEvent(req.body as Buffer, sigHeader);

  return res.status(200).json({ received: true });
}

export async function verifySessionController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const { sessionId } = req.body as VerifySessionInput;
  const booking = await verifyStripeSessionForUser(sessionId, {
    id: req.user.id,
    role: req.user.role,
  });

  return sendResponse(res, 200, "Payment verified and seats confirmed", {
    booking,
  });
}
