import Room from "@/models/Room";
import { api, integer, json, RequestError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { publicRooms, roomFields } from "@/lib/rooms";
import { stayDates } from "@/lib/dates";

export const GET = api(async (request) => {
  const query = request.nextUrl.searchParams;
  const requestedDates = query.has("checkIn") || query.has("checkOut");
  const stay = requestedDates ? stayDates(Object.fromEntries(query)) : undefined;
  const guests = query.has("guests") ? integer(Number(query.get("guests")), "number of guests", 1, 20) : undefined;
  return { rooms: await publicRooms(stay, guests) };
});

export const POST = api(async (request) => {
  await requireAdmin();
  const fields = roomFields(await json(request));
  await connectDB();
  const room = await Room.create(fields);
  if (!room) throw new RequestError("Room could not be created.", 409);
  return { success: true };
});
