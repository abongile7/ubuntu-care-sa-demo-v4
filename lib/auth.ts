import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { sessionDigest } from "@/lib/security";
import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE } from "@/lib/demo-data";

const SESSION_TTL_HOURS = 8;

export type AuthSession = {
  token: string;
  user: Pick<User, "id" | "name" | "email" | "role" | "unit" | "organization">;
};

function sessionExpiryDate() {
  const expiresAt = new Date();
  expiresAt.setTime(expiresAt.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  return expiresAt;
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function createUserSession(user: AuthSession["user"]) {
  const token = randomBytes(32).toString("hex");
  const cookieStore = await cookies();
  const previousToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (previousToken) {
    await prisma.session.deleteMany({ where: { token: sessionDigest(previousToken) } });
  }
  const expiresAt = sessionExpiryDate();

  await prisma.session.create({
    data: {
      token: sessionDigest(token),
      userId: user.id,
      expiresAt
    }
  });

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/"
  });

  return { token, user };
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { token: sessionDigest(token) },
    include: { user: true }
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { token: sessionDigest(token) } }).catch(() => null);
    return null;
  }

  return {
    token,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
      unit: session.user.unit,
      organization: session.user.organization
    }
  };
}

export async function clearAuthSession(token?: string | null) {
  const cookieStore = await cookies();
  const currentToken = token ?? cookieStore.get(SESSION_COOKIE)?.value;

  if (currentToken) {
    await prisma.session.deleteMany({
      where: { token: sessionDigest(currentToken) }
    });
  }

  cookieStore.delete(SESSION_COOKIE);
}

export async function requireAuthSession() {
  const session = await getAuthSession();
  if (!session) {
    throw new Error("UNAUTHENTICATED");
  }
  return session;
}

// The detailed hospital workspace predates the ambulance, billing, and insurer
// workspaces. Its role checks must not implicitly grant new roles chart access.
export async function requireLegacySession() {
  const session = await requireAuthSession();
  if (!["patient", "doctor", "nurse", "admin"].includes(session.user.role)) {
    throw new Error("FORBIDDEN");
  }
  return session;
}
