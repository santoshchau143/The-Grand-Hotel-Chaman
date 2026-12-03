import { api, json, RequestError } from "@/lib/http";
import { createBooking, receiptPath } from "@/lib/bookings";
import { getRazorpay, openOrder } from "@/lib/razorpay";
import { requireGuest } from "@/lib/guests";

export const POST = api(async (request) => {
  const { id } = await requireGuest();
  const body = await json(request);
  if (!["upi", "netbanking"].includes(body.method)) throw new RequestError("Choose an online payment method.");
  getRazorpay();
  const booking = await createBooking(body, body.method, id);
  if (booking.paymentId) return { receipt: receiptPath(booking), complete: true };
  return openOrder(booking);
});
