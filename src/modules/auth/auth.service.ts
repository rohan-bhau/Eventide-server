import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/appError";
import { signAccessToken } from "../../utils/jwt";
import type { LoginInput, RegisterInput } from "./auth.schema";

const BCRYPT_SALT_ROUNDS = 12;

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
