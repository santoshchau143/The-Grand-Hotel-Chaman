import { api, RequestError } from "@/lib/http";
import { settlePayment } from "@/lib/bookings";
import { recordFailure, validSignature } from "@/lib/razorpay";

export const POST = api(async (request) => {
  const raw = Buffer.from(await request.arrayBuffer());
  if (!validSignature(raw, request.headers.get("x-razorpay-signature"), process.env.RAZORPAY_WEBHOOK_SECRET)) {
    throw new RequestError("Invalid webhook signature.", 403);
  }
  let event;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new RequestError("Invalid webhook payload.");
  }
  const payment = event?.payload?.payment?.entity;
  if (payment?.order_id && payment?.id && event.event === "payment.captured") await settlePayment(payment);
  if (event?.event === "payment.failed") await recordFailure(payment);
  return { received: true };
});
