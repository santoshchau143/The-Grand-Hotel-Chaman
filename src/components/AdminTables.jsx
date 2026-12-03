import Link from "next/link";
import BookingActions from "./BookingActions";
import { bookingStatus, reference } from "@/lib/bookings";
import { datesLabel, paymentNames, rupees } from "@/lib/hotel";

export function Status({ children }) {
  return <span className={"status-pill " + (["Pending", "Refund required"].includes(children) ? "waiting" : ["Confirmed", "Paid"].includes(children) ? "complete" : "")}>{children}</span>;
}

export function Pager({ page, last }) {
  if (last <= 1) return null;
  return <nav className="actions pager" aria-label="List pages">
    {page > 1 && <Link className="button button-outline" href={"?page=" + (page - 1)}>Previous</Link>}
    <span>Page {page} of {last}</span>
    {page < last && <Link className="button button-outline" href={"?page=" + (page + 1)}>Next</Link>}
  </nav>;
}

export function BookingsTable({ bookings, editable = false }) {
  if (!bookings.length) return <p className="panel">There are no bookings yet.</p>;
  return <div className="table-wrap"><table>
    <thead><tr><th>Booking</th><th>Guest</th><th>Stay</th><th>Booking status</th><th>Payment</th>{editable && <th>Actions</th>}</tr></thead>
    <tbody>{bookings.map((booking) => {
      const status = bookingStatus(booking);
      return <tr key={String(booking._id)}>
        <td><strong>{reference(booking)}</strong><small>{booking.roomType} · {booking.roomNumber}</small></td>
        <td>{booking.name}<small><a className="text-link" href={"tel:+91" + booking.phone}>{booking.phone}</a></small>{booking.notes && <small>{booking.notes}</small>}</td>
        <td>{datesLabel(booking.checkIn)}<small>to {datesLabel(booking.checkOut)} · {booking.guests} guest{booking.guests === 1 ? "" : "s"}</small></td>
        <td><Status>{status}</Status>{booking.releasedAt && <small>Room released</small>}</td>
        <td>{rupees(booking.amount)}<small>{paymentNames[booking.method]} · {booking.paymentStatus}</small></td>
        {editable && <td><BookingActions id={String(booking._id)} status={status} method={booking.method} paymentStatus={booking.paymentStatus} released={Boolean(booking.releasedAt)} /></td>}
      </tr>;
    })}</tbody>
  </table></div>;
}

export function PaymentsTable({ rows }) {
  if (!rows.length) return <p className="panel">There are no payments yet.</p>;
  return <div className="table-wrap"><table>
    <thead><tr><th>Booking</th><th>Method</th><th>Amount</th><th>Status</th><th>Razorpay reference</th><th>Actions</th></tr></thead>
    <tbody>{rows.map((payment) => <tr key={String(payment._id)}>
      <td>{payment.booking ? reference(payment.booking) : "Unavailable"}<small>{payment.booking?.name}</small></td>
      <td>{paymentNames[payment.method]}</td><td>{rupees(payment.amount)}</td><td><Status>{payment.status}</Status></td>
      <td>{payment.paymentId || payment.orderId || "—"}</td>
      <td>{payment.booking && <BookingActions id={String(payment.booking._id)} status={payment.booking.status} method={payment.method} paymentStatus={payment.status} paymentOnly />}</td>
    </tr>)}</tbody>
  </table></div>;
}

export function EnquiriesTable({ rows }) {
  if (!rows.length) return <p className="panel">There are no event enquiries yet.</p>;
  return <div className="table-wrap"><table>
    <thead><tr><th>Guest</th><th>Event</th><th>Preferred date</th><th>Message</th></tr></thead>
    <tbody>{rows.map((item) => <tr key={String(item._id)}>
      <td>{item.name}<small><a className="text-link" href={"tel:+91" + item.phone}>{item.phone}</a></small></td>
      <td>{item.eventType}</td><td>{datesLabel(item.eventDate)}</td><td>{item.message || "—"}</td>
    </tr>)}</tbody>
  </table></div>;
}
