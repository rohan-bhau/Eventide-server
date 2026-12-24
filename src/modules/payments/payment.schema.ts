import { z } from "zod";

export const verifySessionSchema = z.strictObject({
  sessionId: z.string().trim().min(1, "Stripe session ID is required"),
});

export type VerifySessionInput = z.infer<typeof verifySessionSchema>;
