import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, CircleX, Clock, Phone } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import ReceiptActions, { ReceiptBreakdown, ReceiptReference } from "@/components/ReceiptActions";
import { findReceipt } from "@/lib/bookings";
import { hotel } from "@/lib/hotel";
import { guestPage } from "@/lib/guests";
import { bookingReceipt } from "@/lib/receipts";

export const metadata = { title: "Booking Receipt", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function ReceiptPage({ searchParams }) {
  const { ref } = await searchParams;
  if (typeof ref !== "string") notFound();
  const booking = await findReceipt(ref);
  if (!booking) notFound();
  if (booking.guestAccount) {
    const { id } = await guestPage("/booking-success?ref=" + ref);
    if (String(booking.guestAccount) !== id) notFound();
  }
  const receipt = bookingReceipt(booking);
  const Icon = receipt.status === "Confirmed" ? CalendarCheck : receipt.status === "Cancelled" ? CircleX : Clock;
  const paymentTone = receipt.payment.paid ? "complete"
    : ["Payment pending", "Unpaid", "Refund required"].includes(receipt.payment.status) ? "waiting" : "";
  return <>
    <PageIntro title="Booking receipt" />
    <section className="section receipt-section"><article className="shell panel receipt">
      <header className="receipt-status" data-status={receipt.status}>
        <div className="receipt-status-icon"><Icon size={23} aria-hidden="true" /></div>
        <div><h2>{receipt.title}</h2><p>{receipt.description}</p></div>
      </header>
      <ReceiptReference reference={receipt.reference} />
      <section className="receipt-block" aria-labelledby="receipt-stay">
        <h3 id="receipt-stay">Stay details</h3>
        <dl className="receipt-stay">
          {receipt.stay.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
      <section className="receipt-block" aria-labelledby="receipt-payment">
        <div className="receipt-payment-heading">
          <div><h3 id="receipt-payment">Payment</h3><p>{receipt.payment.method}</p></div>
          <span className={"status-pill " + paymentTone}>{receipt.payment.status}</span>
        </div>
        <ReceiptBreakdown charges={receipt.charges} />
        <dl className="receipt-total"><div><dt>{receipt.total[0]}</dt><dd>{receipt.total[1]}</dd></div></dl>
      </section>
      <ReceiptActions key={receipt.reference} canRefresh={receipt.canRefresh} downloadHref={"/api/bookings/receipt?ref=" + ref} />
      <nav className="actions receipt-links receipt-actions" aria-label="Booking links">
        {booking.guestAccount && <Link className="text-link" href="/my-bookings">My bookings</Link>}
        <a className="text-link" href={"tel:+91" + hotel.phones[0]}><Phone size={16} aria-hidden="true" /> Contact reception</a>
        <Link className="text-link" href="/">Back to home</Link>
      </nav>
    </article></section>
  </>;
}
