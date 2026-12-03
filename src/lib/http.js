import { NextResponse } from "next/server";
import { normalizeIndianMobile } from "./phone.js";

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function api(handler) {
  return async (...args) => {
    try {
      const value = await handler(...args);
      return value instanceof Response ? value : NextResponse.json(value, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch (error) {
      if (error instanceof RequestError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      if (error?.code === 11000) {
        return NextResponse.json({ error: "That record already exists. Please try again." }, { status: 409 });
      }
      console.error("Hotel API error:", error?.name);
      return NextResponse.json({ error: "Service temporarily unavailable. Please try again or call the hotel." }, { status: 503 });
    }
  };
}

export function sameSite(request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    throw new RequestError("Cross-site requests are not accepted.", 403);
  }
}

export async function json(request) {
  sameSite(request);
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw new RequestError("Expected a JSON request.", 415);
  }
  try {
    const body = await request.text();
    if (body.length > 8192) throw new Error();
    const data = JSON.parse(body);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new RequestError("Invalid request.");
  }
}

export function field(value, label, limit, required = true) {
  const clean = typeof value === "string" ? value.trim() : "";
  if (clean.length > limit || (required && !clean)) throw new RequestError("Enter a valid " + label + ".");
  return clean;
}

export function phone(value) {
  const number = normalizeIndianMobile(typeof value === "string" ? value.trim() : value);
  if (!number) throw new RequestError("Enter a valid Indian mobile number.");
  return number;
}

export function integer(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw new RequestError("Enter a valid " + label + ".");
  return value;
}

export function objectId(value) {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) throw new RequestError("Invalid record identifier.");
  return value;
}
