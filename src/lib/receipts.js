import { bookingRoomLabels, paymentStatusLabel, receiptDetails } from "./bookings.js";
import { datesLabel, paymentNames, rupees } from "./hotel.js";

export function bookingReceipt(booking) {
  const receipt = receiptDetails(booking);
  const { status, method, paymentStatus } = receipt;
  const multiple = receipt.rooms.length > 1;
  const room = multiple ? "rooms are" : "room is";
  let description = "Online payment is awaiting verification. Refresh the receipt to check the latest status.";
  if (paymentStatus === "Refund required") description = "Payment was received and a refund is required. Contact reception with your booking reference.";
  else if (paymentStatus === "Refunded") description = "A refund has been recorded for this booking.";
  else if (status === "Confirmed") {
    description = method === "counter" && paymentStatus === "Unpaid"
      ? `Your ${room} confirmed. Pay the booking total at reception.`
      : `Your ${room} confirmed. Keep this receipt for check-in.`;
  } else if (status === "Cancelled") description = "This reservation has been cancelled.";
  else if (status === "Expired") description = "The checkout hold has expired. If you completed a payment, check this receipt again or contact reception.";
  else if (method === "counter") description = "Reception will review this booking request. Keep this link to check the status.";

  return {
    reference: receipt.reference, status, description,
    title: "Booking " + status.toLowerCase(),
    stay: [
      [multiple ? `Rooms (${receipt.rooms.length})` : "Room", bookingRoomLabels(booking).join(", ")],
      ["Check-in", datesLabel(receipt.checkIn)],
      ["Check-out", datesLabel(receipt.checkOut)],
      ["Guests", receipt.guests],
    ],
    charges: [
      ...(multiple ? receipt.rooms.map(({ roomNumber, price }) => [`Room ${roomNumber} per night`, rupees(price)]) : []),
      [multiple ? "Combined nightly rate" : "Nightly rate", rupees(receipt.price)],
      ["Nights", receipt.nights],
    ],
    payment: {
      method: paymentNames[method],
      status: paymentStatusLabel(receipt),
      paid: paymentStatus === "Paid",
    },
    canRefresh: ["Pending", "Expired"].includes(status)
      || (status === "Confirmed" && paymentStatus === "Unpaid")
      || paymentStatus === "Refund required",
    total: [paymentStatus === "Paid" ? "Amount paid" : "Booking total", rupees(receipt.amount)],
  };
}
