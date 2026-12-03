import { createHash, randomBytes } from "node:crypto";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { connectDB, transaction } from "./mongodb.js";
import { blockingBookings } from "./rooms.js";
import { stayDates } from "./dates.js";
import { field, integer, objectId, phone, RequestError } from "./http.js";
import { hotelToday, nightMs } from "./hotel.js";

export const holdMinutes = 15;

async function lockRoom(roomId, session, activeOnly = true) {
  const filter = { _id: roomId };
  if (activeOnly) filter.active = true;
  // Writing the room document serializes transactions that can allocate it.
  return Room.findOneAndUpdate(filter, { $inc: { reservationVersion: 1 } }, { session });
}

async function hasConflict(booking, session) {
  return Boolean(await Booking.exists({
    _id: { $ne: booking._id }, room: booking.room, ...blockingBookings(),
  }).session(session));
}

export async function syncPayment(booking, session) {
  await Payment.updateOne({ booking: booking._id }, {
    $set: {
      method: booking.method, amount: booking.amount, status: booking.paymentStatus,
      ...(booking.orderId && { orderId: booking.orderId }),
      ...(booking.paymentId && { paymentId: booking.paymentId }),
    },
  }, { upsert: true, session });
}

function bookingInput(input, method) {
  const { checkIn, checkOut, nights } = stayDates(input);
  const requestKey = field(input.requestKey, "booking request", 36);
  if (!/^[a-f\d-]{36}$/i.test(requestKey)) throw new RequestError("Start a new booking request.");
  const data = {
    name: field(input.name, "full name", 100),
    phone: phone(input.phone),
    room: objectId(input.room),
    guests: integer(input.guests, "number of guests", 1, 20),
    notes: field(input.notes, "special request", 1000, false),
    checkIn, checkOut, method,
  };
  const expectedPrice = integer(input.expectedPrice, "nightly rate", 100, 10000000);
  const fingerprint = createHash("sha256").update(JSON.stringify({ ...data, expectedPrice })).digest("hex");
  return { data, fingerprint, requestKey, nights, expectedPrice };
}

export async function createBooking(input, method, guestAccount) {
  const { data, fingerprint, requestKey, nights, expectedPrice } = bookingInput(input, method);
  function reuse(booking) {
    if (String(booking.guestAccount) !== guestAccount) {
      throw new RequestError("Start a new booking request.", 409);
    }
    if (booking.fingerprint !== fingerprint) throw new RequestError("Start a new request to change booking details.", 409);
    return booking;
  }
  try {
    return await transaction(async (session) => {
      const previous = await Booking.findOne({ requestKey }).select("+token +fingerprint").session(session);
      if (previous) return reuse(previous);
      const room = await lockRoom(data.room, session);
      if (!room || room.capacity < data.guests || room.demo && method !== "counter") {
        throw new RequestError("This room is unavailable for the selected booking.", 409);
      }
      if (room.price !== expectedPrice) {
        throw new RequestError("The nightly rate changed. Check availability again to see the new price.", 409);
      }
      const booking = new Booking({
        ...data, guestAccount, fingerprint, requestKey, token: randomBytes(24).toString("hex"),
        roomNumber: room.number, roomType: room.type, price: room.price, amount: room.price * nights,
        ...(method !== "counter" && { holdUntil: new Date(Date.now() + holdMinutes * 60_000) }),
      });
      if (await hasConflict(booking, session)) throw new RequestError("That room has already been booked. Choose another room.", 409);
      await booking.save({ session });
      await syncPayment(booking, session);
      return booking;
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const previous = await Booking.findOne({ requestKey }).select("+token +fingerprint");
    if (!previous) throw error;
    return reuse(previous);
  }
}

export function bookingStatus(booking) {
  if (booking.status === "Pending" && booking.method !== "counter" && +new Date(booking.holdUntil) <= Date.now()) {
    return "Expired";
  }
  return booking.status;
}

export function reference(booking) {
  return "GHC-" + String(booking._id).toUpperCase();
}

export function receiptPath(booking) {
  return "/booking-success?ref=" + booking.token;
}

export async function findReceipt(token) {
  if (!/^[a-f\d]{48}$/.test(token ?? "") || !process.env.MONGODB_URI) return null;
  await connectDB();
  return Booking.findOne({ token }).lean();
}

export function guestBookings(guestId, limit, skip = 0) {
  return Booking.find({ guestAccount: guestId })
    .select("roomType status paymentStatus method amount price guests checkIn checkOut holdUntil +token")
    .sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
}

export function receiptDetails(booking) {
  return {
    reference: reference(booking), status: bookingStatus(booking),
    paymentStatus: booking.paymentStatus, method: booking.method,
    amount: booking.amount, price: booking.price, roomType: booking.roomType, roomNumber: booking.roomNumber, guests: booking.guests,
    checkIn: booking.checkIn, checkOut: booking.checkOut,
    nights: (Date.parse(booking.checkOut) - Date.parse(booking.checkIn)) / nightMs,
  };
}

export async function adminBooking(id, action) {
  if (!["confirm", "cancel", "release", "paid", "refunded"].includes(action)) throw new RequestError("Invalid booking action.");
  return transaction(async (session) => {
    const booking = await Booking.findById(id).session(session);
    if (!booking) throw new RequestError("Booking not found.", 404);
    if (action === "confirm") {
      if (booking.method !== "counter" || booking.status !== "Pending" || booking.checkIn < hotelToday()) {
        throw new RequestError("Only upcoming, pending counter bookings can be confirmed.", 409);
      }
      const room = await lockRoom(booking.room, session);
      if (!room || await hasConflict(booking, session)) throw new RequestError("This room is already reserved or unavailable.", 409);
      booking.status = "Confirmed";
    }
    if (action === "cancel") {
      if (booking.status === "Cancelled") return booking;
      await lockRoom(booking.room, session, false);
      booking.status = "Cancelled";
      booking.holdUntil = undefined;
      if (booking.paymentStatus === "Paid") booking.paymentStatus = "Refund required";
    }
    if (action === "release") {
      if (booking.releasedAt) return booking;
      if (booking.status !== "Confirmed") throw new RequestError("Only a confirmed booking can be released.", 409);
      await lockRoom(booking.room, session, false);
      booking.releasedAt = new Date();
    }
    if (action === "paid") {
      if (booking.method !== "counter" || booking.status !== "Confirmed" || booking.paymentStatus !== "Unpaid") {
        throw new RequestError("Only unpaid, confirmed counter bookings can be marked paid.", 409);
      }
      booking.paymentStatus = "Paid";
    }
    if (action === "refunded") {
      if (booking.paymentStatus !== "Refund required") throw new RequestError("This booking does not have a refund to record.", 409);
      booking.paymentStatus = "Refunded";
    }
    await booking.save({ session });
    await syncPayment(booking, session);
    return booking;
  });
}

export async function settlePayment(payment) {
  return transaction(async (session) => {
    const booking = await Booking.findOne({ orderId: payment.order_id }).select("+token").session(session);
    if (!booking) return null;
    if (payment.status !== "captured" || payment.currency !== "INR" || payment.amount !== booking.amount) {
      throw new RequestError("Payment has not been captured for the booking amount.", 409);
    }
    if (booking.paymentId) {
      if (booking.paymentId !== payment.id) throw new RequestError("This order already has a recorded payment.", 409);
      return booking;
    }
    const room = await lockRoom(booking.room, session, false);
    const validStay = booking.status === "Pending" && booking.checkIn >= hotelToday();
    const hasHold = booking.holdUntil && +booking.holdUntil > Date.now();
    const canConfirm = validStay && room && (room.active || hasHold) && !await hasConflict(booking, session);
    const matchingMethod = payment.method === booking.method;
    booking.paymentId = payment.id;
    booking.holdUntil = undefined;
    booking.status = canConfirm && matchingMethod ? "Confirmed" : "Cancelled";
    booking.paymentStatus = canConfirm && matchingMethod ? "Paid" : "Refund required";
    await booking.save({ session });
    await syncPayment(booking, session);
    return booking;
  });
}
