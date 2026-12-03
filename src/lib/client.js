import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function useHydrated() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}

export async function requestJSON(url, data, method = "POST") {
  const response = await fetch(url, data === undefined ? { cache: "no-store" } : {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}

export function bookingDraft(guestId) {
  return "ghc-booking-draft:" + guestId;
}
