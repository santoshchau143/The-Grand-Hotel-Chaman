import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import Razorpay from "razorpay";
import Booking from "../models/Booking.js";
import { connectDB, transaction } from "./mongodb.js";
import { bookingStatus, receiptPath, settlePayment, syncPayment } from "./bookings.js";
import { RequestError } from "./http.js";

export function razorpayReady() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);
}

export function getRazorpay() {
  if (!razorpayReady()) throw new RequestError("Online payments are unavailable. Select Pay at Counter.", 503);
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
}

export function validSignature(body, signature, secret) {
  if (!secret || typeof signature !== "string" || !/^[a-f\d]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

function orderDetails(booking) {
  return {
    key: process.env.RAZORPAY_KEY_ID,
    orderId: booking.orderId,
    amount: booking.amount,
    receipt: receiptPath(booking),
    timeout: Math.max(1, Math.floor((+booking.holdUntil - Date.now()) / 1000)),
  };
}

export async function openOrder(booking) {
  if (bookingStatus(booking) !== "Pending") throw new RequestError("This checkout is closed. Start a new booking.", 409);
  if (booking.orderId) return orderDetails(booking);

  const client = getRazorpay();
  const claim = randomUUID();
  const now = new Date();
  const owned = await Booking.findOneAndUpdate({
    _id: booking._id,
    orderId: { $exists: false },
    holdUntil: { $gt: now },
    status: "Pending",
    $or: [{ orderClaim: { $exists: false } }, { orderClaim: { $lte: now } }],
  }, { $set: { orderClaim: new Date(+now + 30_000), orderClaimId: claim } });
  if (!owned) throw new RequestError("Checkout is being prepared. Try again in a moment.", 409);

  try {
    const order = await client.orders.create({
      amount: booking.amount, currency: "INR", receipt: String(booking._id), partial_payment: false,
    });
    return await transaction(async (session) => {
      const saved = await Booking.findOneAndUpdate(
        { _id: booking._id, orderClaimId: claim, status: "Pending", holdUntil: { $gt: new Date() } },
        { $set: { orderId: order.id }, $unset: { orderClaim: "", orderClaimId: "" } },
        { returnDocument: "after", session },
      ).select("+token");
      if (!saved) throw new RequestError("This checkout has closed. Start a new booking.", 409);
      await syncPayment(saved, session);
      return orderDetails(saved);
    });
  } catch (error) {
    await Booking.updateOne({ _id: booking._id, orderClaimId: claim }, {
      $unset: { orderClaim: "", orderClaimId: "" },
    });
    throw error;
  }
}

export async function recordFailure(payment) {
  if (!payment?.order_id || payment.status !== "failed") return;
  await transaction(async (session) => {
    const booking = await Booking.findOneAndUpdate(
      { orderId: payment.order_id, status: "Pending", paymentStatus: "Unpaid" },
      { $set: { paymentStatus: "Failed" } },
      { returnDocument: "after", session },
    );
    if (booking) await syncPayment(booking, session);
  });
}

export async function bookingForOrder(orderId, guestAccount) {
  if (typeof orderId !== "string" || !/^order_[a-z\d]+$/i.test(orderId)) {
    throw new RequestError("Invalid payment order.");
  }
  await connectDB();
  const booking = await Booking.findOne({ orderId, guestAccount });
  if (!booking) throw new RequestError("Payment order not found.", 404);
  return booking;
}

export async function verifyBookingPayment(bookingId) {
  await connectDB();
  const booking = await Booking.findById(bookingId).lean();
  if (!booking) throw new RequestError("Booking not found.", 404);
  if (booking.method === "counter" || !booking.orderId) {
    throw new RequestError("This booking has no Razorpay order.", 409);
  }
  if (booking.paymentId) return booking;
  const { items } = await getRazorpay().orders.fetchPayments(booking.orderId);
  const captured = items.find((payment) => payment.order_id === booking.orderId && payment.status === "captured");
  if (!captured) throw new RequestError("Razorpay has no captured payment for this order yet.", 409);
  const settled = await settlePayment(captured);
  if (!settled) throw new RequestError("Payment order not found.", 404);
  return settled;
}
