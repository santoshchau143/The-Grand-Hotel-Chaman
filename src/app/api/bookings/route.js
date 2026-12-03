import { api, json } from "@/lib/http";
import { createBooking, receiptPath } from "@/lib/bookings";
import { requireGuest } from "@/lib/guests";

export const POST = api(async (request) => {
  const { id } = await requireGuest();
  const booking = await createBooking(await json(request), "counter", id);
  return { receipt: receiptPath(booking) };
});
