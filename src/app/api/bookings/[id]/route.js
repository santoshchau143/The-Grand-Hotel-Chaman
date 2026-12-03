import { api, json, objectId } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminBooking, bookingStatus } from "@/lib/bookings";

export const PATCH = api(async (request, { params }) => {
  await requireAdmin();
  const { action } = await json(request);
  const booking = await adminBooking(objectId((await params).id), action);
  return { status: bookingStatus(booking), paymentStatus: booking.paymentStatus, released: Boolean(booking.releasedAt) };
});
