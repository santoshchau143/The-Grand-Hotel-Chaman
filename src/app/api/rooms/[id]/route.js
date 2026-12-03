import Room from "@/models/Room";
import { api, json, objectId, RequestError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { roomFields } from "@/lib/rooms";

export const PATCH = api(async (request, { params }) => {
  await requireAdmin();
  const fields = roomFields(await json(request));
  await connectDB();
  const room = await Room.findByIdAndUpdate(objectId((await params).id), fields, { runValidators: true });
  if (!room) throw new RequestError("Room not found.", 404);
  return { success: true };
});
