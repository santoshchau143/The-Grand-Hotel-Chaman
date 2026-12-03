import { NextResponse } from "next/server";
import { cookieOptions, guestCookie } from "@/lib/auth";
import { api, sameSite } from "@/lib/http";

export const POST = api((request) => {
  sameSite(request);
  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  response.cookies.set(guestCookie, "", { ...cookieOptions, maxAge: 0 });
  return response;
});
