import { NextResponse } from "next/server";
import { cookieOptions } from "@/lib/auth";
import { api, json } from "@/lib/http";
import { passwordResetGrantSeconds, requestPasswordReset, resetGuestPassword, resetWithGuestRecoveryCode, verifyPasswordResetCode } from "@/lib/guest-recovery";

export const POST = api(async (request) => requestPasswordReset(await json(request)));

const resetCookie = "ghc_password_reset";
const resetOptions = { ...cookieOptions, path: "/api/guest/password-reset" };

export const PATCH = api(async (request) => {
  const grant = await verifyPasswordResetCode(await json(request));
  const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(resetCookie, grant, { ...resetOptions, maxAge: passwordResetGrantSeconds });
  return response;
});

export const PUT = api(async (request) => {
  const input = await json(request);
  if (input.channel === "backup") await resetWithGuestRecoveryCode(input);
  else await resetGuestPassword(input, request.cookies.get(resetCookie)?.value);
  const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(resetCookie, "", { ...resetOptions, maxAge: 0 });
  return response;
});
