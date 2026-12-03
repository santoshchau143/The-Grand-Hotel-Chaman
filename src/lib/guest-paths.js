const accountDestinations = new Set(["/booking", "/checkout", "/my-bookings", "/booking-success", "/recovery-phone", "/profile"]);

export function accountDestination(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 300) return "/my-bookings";
  const base = "https://hotel.invalid";
  try {
    const url = new URL(value, base);
    if (url.origin === base && accountDestinations.has(url.pathname)) return url.pathname + url.search;
  } catch {
    // An invalid return URL falls back to the guest's account.
  }
  return "/my-bookings";
}

export function accountLink(page, next) {
  return page + "?next=" + encodeURIComponent(accountDestination(next));
}
