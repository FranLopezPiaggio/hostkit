import { cookies } from "next/headers";
import { UnauthorizedError } from "./errors";
import {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  type AdminSession,
} from "./session";

export {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  type AdminSession,
};

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export async function getSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
