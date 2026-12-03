import { api, json, RequestError } from "@/lib/http";
import { receiptPath, settlePayment } from "@/lib/bookings";
import { bookingForOrder, getRazorpay, validSignature } from "@/lib/razorpay";
import { requireGuest } from "@/lib/guests";

export const POST = api(async (request) => {
  const { id } = await requireGuest();
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await json(request);
  if (typeof razorpay_payment_id !== "string" || !/^pay_[a-z\d]+$/i.test(razorpay_payment_id)) {
    throw new RequestError("Invalid payment identifier.");
  }
  const order = await bookingForOrder(razorpay_order_id, id);
  if (!validSignature(order.orderId + "|" + razorpay_payment_id, razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
    throw new RequestError("Invalid payment signature.", 403);
  }
  const payment = await getRazorpay().payments.fetch(razorpay_payment_id);
  if (payment.order_id !== order.orderId) throw new RequestError("Payment order does not match.", 409);
  const booking = await settlePayment(payment);
  if (!booking) throw new RequestError("Payment order not found.", 404);
  return { receipt: receiptPath(booking) };
});
