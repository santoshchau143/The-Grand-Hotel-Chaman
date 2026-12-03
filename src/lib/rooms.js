import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import { connectDB } from "./mongodb.js";
import { photos, roomTypes } from "./hotel.js";
import { field, integer, RequestError } from "./http.js";

export function blockingBookings(now = new Date()) {
  return {
    releasedAt: null,
    $or: [
      { status: "Confirmed" },
      { status: "Pending", method: "counter" },
      { status: "Pending", holdUntil: { $gt: now } },
    ],
  };
}

export async function publicRooms({ guests, availableOnly = false } = {}) {
  if (!process.env.MONGODB_URI) return [];
  await connectDB();
  const filter = { active: true };
  if (availableOnly) filter._id = { $nin: await Booking.distinct("room", blockingBookings()) };
  if (guests) filter.capacity = { $gte: guests };
  return Room.find(filter).select("number type price capacity image active demo").sort({ price: 1, number: 1 }).lean();
}

export function roomFields(input) {
  if (!roomTypes.includes(input.type)) throw new RequestError("Choose an AC or Non-AC room.");
  if (typeof input.active !== "boolean" || typeof input.demo !== "boolean") {
    throw new RequestError("Choose the room visibility and pricing status.");
  }
  const image = field(input.image, "image path", 300, false) || photos[input.type];
  if (!/^\/images\/[\w.-]+$/.test(image)) throw new RequestError("Choose a photo from the hotel gallery.");
  return {
    number: field(input.number, "room number", 30),
    type: input.type,
    price: integer(input.price, "price", 100, 10000000),
    capacity: integer(input.capacity, "capacity", 1, 20),
    active: input.active,
    demo: input.demo,
    image,
  };
}
