import Room from "@/models/Room";
import Booking from "@/models/Booking";
import { api, json, objectId, RequestError, sameSite } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { connectDB, transaction } from "@/lib/mongodb";
import { blockingBookings, bookingRoomFilter, roomFields } from "@/lib/rooms";
import { hotelToday } from "@/lib/hotel";

export const PATCH = api(async (request, { params }) => {
  await requireAdmin();
  const fields = roomFields(await json(request));
  await connectDB();
  const room = await Room.findByIdAndUpdate(objectId((await params).id), fields, { runValidators: true });
  if (!room) throw new RequestError("Room not found.", 404);
  return { success: true };
});

export const DELETE = api(async (request, { params }) => {
  await requireAdmin();
  sameSite(request);
  const id = objectId((await params).id);
  await transaction(async (session) => {
    // Delete inside the transaction so a conflicting reservation write retries.
    const room = await Room.findByIdAndDelete(id, { session });
    if (!room) return;
    if (await Booking.exists({ $and: [bookingRoomFilter([id]), blockingBookings({ checkIn: hotelToday() })] }).session(session)) {
      throw new RequestError("Cancel or release current and upcoming reservations before deleting this room.", 409);
    }
  });
  return { success: true };
});
