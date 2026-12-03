import { findReceipt } from "@/lib/bookings";
import { requireGuest } from "@/lib/guests";
import { hotel } from "@/lib/hotel";
import { api, RequestError } from "@/lib/http";
import { bookingReceipt } from "@/lib/receipts";

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

export const GET = api(async (request) => {
  const booking = await findReceipt(request.nextUrl.searchParams.get("ref"));
  if (!booking || booking.guestAccount && String(booking.guestAccount) !== (await requireGuest()).id) {
    throw new RequestError("Receipt not found.", 404);
  }
  const { reference, title, description, stay, charges, payment, total } = bookingReceipt(booking);
  const lines = [...stay, ...charges, ["Payment", payment.method + " · " + payment.status]];
  const rows = [...lines, total].map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  return new Response(`<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Booking receipt · ${escapeHtml(reference)}</title>
<style>body{font:1rem/1.55 system-ui,sans-serif;color:#24201b;margin:2rem auto;padding:0 1rem;max-width:42rem}dl div{display:flex;justify-content:space-between;gap:1rem;padding:.6rem 0;border-bottom:1px solid #ddd}dd{margin:0;text-align:right}dl div:last-child{font-weight:700}</style>
</head><body><h1>${escapeHtml(hotel.name)}</h1><p>${escapeHtml(hotel.address)}</p><h2>${escapeHtml(title)}</h2>
<p>${escapeHtml(reference)}</p><p>${escapeHtml(description)}</p><dl>${rows}</dl></body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${reference}.html"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
