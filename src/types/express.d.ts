import type { SafeUser } from "../modules/auth/auth.service";

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
    }
  }
}

export {};
