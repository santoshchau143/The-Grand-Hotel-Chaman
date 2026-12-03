import { NextResponse } from "next/server";
import Admin from "@/models/Admin";
import { adminCookie, adminToken, cookieOptions, sessionSeconds } from "@/lib/auth";
import { api, json } from "@/lib/http";
import { signInAccount } from "@/lib/credentials";

export const POST = api(async (request) => {
  const admin = await signInAccount(Admin, await json(request));
  const response = NextResponse.json({ success: true });
  response.cookies.set(adminCookie, await adminToken(admin), { ...cookieOptions, maxAge: sessionSeconds });
  return response;
});
