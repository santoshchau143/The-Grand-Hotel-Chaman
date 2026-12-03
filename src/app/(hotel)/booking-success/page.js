import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, Clock, Phone } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import ReceiptActions from "@/components/ReceiptActions";
import { findReceipt, receiptDetails } from "@/lib/bookings";
import { datesLabel, hotel, paymentNames, rupees } from "@/lib/hotel";
import { guestPage } from "@/lib/guests";

export const metadata = { title: "Booking Receipt", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

function description({ status, method, paymentStatus }) {
  if (paymentStatus === "Refund required") return "Payment was received and a refund is required. Contact reception with your booking reference.";
  if (paymentStatus === "Refunded") return "A refund has been recorded for this booking.";
  if (status === "Confirmed") return "Your room is confirmed. Keep this receipt for check-in.";
  if (status === "Cancelled") return "This reservation has been cancelled.";
  if (status === "Expired") return "The checkout hold has expired. If you completed a payment, check this page again or contact reception.";
  if (method === "counter") return "Reception will review your request and confirm your booking subject to availability. Keep this link to check the status.";
  return "Online payment is awaiting verification. Refresh this page to check the latest status.";
}

export default async function ReceiptPage({ searchParams }) {
  const { ref } = await searchParams;
  if (typeof ref !== "string") notFound();
  const booking = await findReceipt(ref);
  if (!booking) notFound();
  if (booking.guestAccount) {
    const { id } = await guestPage("/booking-success?ref=" + ref);
    if (String(booking.guestAccount) !== id) notFound();
  }
  const receipt = receiptDetails(booking);
  const Icon = receipt.status === "Confirmed" ? CalendarCheck : Clock;
  return <>
    <PageIntro label="Reservations" title="Booking receipt">{receipt.reference}</PageIntro>
    <section className="section"><article className="shell panel receipt">
      <div className="form-heading"><Icon size={24} /><h2>{receipt.status === "Pending" ? "Booking pending" : "Booking " + receipt.status.toLowerCase()}</h2></div>
      <p>{description(receipt)}</p>
      <dl className="summary-lines">
        <div><dt>Room</dt><dd>{receipt.roomNumber && <>{receipt.roomNumber} · </>}{receipt.roomType}</dd></div>
        <div><dt>Check-in</dt><dd>{datesLabel(receipt.checkIn)}</dd></div>
        <div><dt>Check-out</dt><dd>{datesLabel(receipt.checkOut)}</dd></div>
        <div><dt>Guests</dt><dd>{receipt.guests}</dd></div>
        <div><dt>Nightly rate</dt><dd>{rupees(receipt.price)}</dd></div>
        <div><dt>Nights</dt><dd>{receipt.nights}</dd></div>
        <div><dt>Payment</dt><dd>{paymentNames[receipt.method]} · {receipt.paymentStatus}</dd></div>
        <div className="summary-total"><dt>{receipt.paymentStatus === "Paid" ? "Amount paid" : "Booking total"}</dt><dd>{rupees(receipt.amount)}</dd></div>
      </dl>
      <ReceiptActions pending={["Pending", "Expired"].includes(receipt.status)} />
      {booking.guestAccount && <div className="receipt-actions"><Link className="text-link" href="/my-bookings">My bookings</Link></div>}
      <div className="actions receipt-actions"><a className="text-link" href={"tel:+91" + hotel.phones[0]}><Phone size={16} /> Contact reception</a><Link className="text-link" href="/booking">Book another stay</Link></div>
    </article></section>
  </>;
}
