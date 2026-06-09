import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./_core/env";

const secret = new TextEncoder().encode(ENV.cookieSecret);

export interface SessionPayload {
  userId: number;
  email: string;
  role: "guard" | "controller" | "admin";
  iat?: number;
  exp?: number;
}

/**
 * Create a JWT session token for local authentication
 */
export async function createSessionToken(
  payload: Omit<SessionPayload, "iat" | "exp">
): Promise<string> {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  return token;
}

/**
 * Verify and decode a JWT session token
 */
export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const verified = await jwtVerify(token, secret);
    return verified.payload as unknown as SessionPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Extract session token from cookie string
 */
export function extractSessionToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";").map((c) => c.trim());
  const sessionCookie = cookies.find((c) => c.startsWith("local_session="));

  if (!sessionCookie) return null;

  return sessionCookie.split("=")[1];
}
