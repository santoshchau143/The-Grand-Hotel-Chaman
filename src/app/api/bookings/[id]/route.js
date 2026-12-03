import { api, json, objectId } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { adminBooking, bookingStatus } from "@/lib/bookings";
import { verifyBookingPayment } from "@/lib/razorpay";

export const PATCH = api(async (request, { params }) => {
  await requireAdmin();
  const { action } = await json(request);
  const id = objectId((await params).id);
  const booking = action === "verify" ? await verifyBookingPayment(id) : await adminBooking(id, action);
  return { status: bookingStatus(booking), paymentStatus: booking.paymentStatus, released: Boolean(booking.releasedAt) };
});
