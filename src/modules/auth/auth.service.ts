import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { signAccessToken } from "../../utils/jwt";
import type { GoogleLoginInput, LoginInput, RegisterInput } from "./auth.schema";

const BCRYPT_SALT_ROUNDS = 12;
const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
  isBlocked: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{
  select: typeof SAFE_USER_SELECT;
}>;

export interface AuthResult {
  user: SafeUser;
  token: string;
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    },
    select: SAFE_USER_SELECT,
  });

  const token = signAccessToken({ sub: user.id, role: user.role });

  return { user, token };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const record = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...SAFE_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!record || !record.passwordHash) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    record.passwordHash
  );

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  if (record.isBlocked) {
    throw new AppError(
      403,
      "Your account has been blocked. Contact an administrator."
    );
  }

  const { passwordHash: _passwordHash, ...user } = record;
  const token = signAccessToken({ sub: user.id, role: user.role });

  return { user, token };
}

export async function loginWithGoogle(
  input: GoogleLoginInput
): Promise<AuthResult> {
  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: input.idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(401, "Invalid Google authentication token");
  }

  if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
    throw new AppError(401, "Google account email must be verified");
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const displayName = payload.name?.trim() || normalizedEmail.split("@")[0] || "Eventide User";

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: payload.sub }, { email: normalizedEmail }],
    },
    select: {
      ...SAFE_USER_SELECT,
      googleId: true,
    },
  });

  if (user) {
    if (user.isBlocked) {
      throw new AppError(
        403,
        "Your account has been blocked. Contact an administrator."
      );
    }

    // Link Google ID to an existing email/password account on first Google sign-in.
    if (!user.googleId || (!user.avatarUrl && payload.picture)) {
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? payload.sub,
          avatarUrl: user.avatarUrl ?? payload.picture ?? null,
        },
        select: SAFE_USER_SELECT,
      });

      const token = signAccessToken({ sub: updated.id, role: updated.role });
      return { user: updated, token };
    }

    const { googleId: _googleId, ...safeUser } = user;
    const token = signAccessToken({ sub: safeUser.id, role: safeUser.role });
    return { user: safeUser, token };
  }

  const created = await prisma.user.create({
    data: {
      name: displayName,
      email: normalizedEmail,
      googleId: payload.sub,
      avatarUrl: payload.picture ?? null,
      role: "ATTENDEE",
    },
    select: SAFE_USER_SELECT,
  });

  const token = signAccessToken({ sub: created.id, role: created.role });
  return { user: created, token };
}
