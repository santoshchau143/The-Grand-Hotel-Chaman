import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { RequestError } from "./http.js";

export const adminCookie = "ghc_admin";
export const guestCookie = "ghc_guest";
export const sessionSeconds = 60 * 60 * 8;
const adminIssuer = "grand-hotel-chaman";
const guestIssuer = "grand-hotel-chaman-guest";
export const cookieOptions = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function secret() {
  const key = process.env.JWT_SECRET ?? "";
  if (key.length < 32) {
    console.error("Session configuration error: JWT_SECRET must contain at least 32 characters.");
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }
  return new TextEncoder().encode(key);
}

function signSession(id, issuer, claims = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());
}

async function readSession(cookie, issuer) {
  const token = (await cookies()).get(cookie)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"], issuer,
    });
    return /^[a-f\d]{24}$/.test(payload.sub ?? "") ? payload : null;
  } catch {
    return null;
  }
}

export function adminToken(admin) {
  return signSession(admin._id, adminIssuer);
}

export async function adminSession() {
  return (await readSession(adminCookie, adminIssuer))?.sub ?? null;
}

export function guestToken(guest) {
  return signSession(guest._id, guestIssuer, { version: guest.sessionVersion ?? 0 });
}

export async function guestSession() {
  const session = await readSession(guestCookie, guestIssuer);
  return session ? { id: session.sub, version: session.version ?? 0 } : null;
}

export async function requireAdmin() {
  const id = await adminSession();
  if (!id) throw new RequestError("Please sign in as an administrator.", 401);
  return id;
}
