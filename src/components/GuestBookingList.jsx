import Link from "next/link";
import { bookingRoomLabels, paymentStatusLabel, receiptDetails, receiptPath } from "@/lib/bookings";
import { datesLabel, paymentNames, rupees } from "@/lib/hotel";

export default function GuestBookingList({ bookings, heading: Heading = "h2" }) {
  if (!bookings.length) return <p className="panel">You haven’t booked a room with this account yet.</p>;

  return <div className="guest-history">
    {bookings.map((booking) => {
      const receipt = receiptDetails(booking);
      const statusClass = receipt.status === "Confirmed" ? "complete" : receipt.status === "Pending" ? "waiting" : "";
      return <article className="panel form-stack" key={receipt.reference}>
        <div className="guest-stay-heading">
          <Heading>{receipt.rooms.length > 1 ? `${receipt.rooms.length} rooms` : receipt.rooms[0].roomType}</Heading>
          <span className={"status-pill " + statusClass}>{receipt.status}</span>
        </div>
        {receipt.rooms.length > 1 && <p>{bookingRoomLabels(booking).join(", ")}</p>}
        <p className="muted">{datesLabel(receipt.checkIn)} to {datesLabel(receipt.checkOut)}</p>
        <p>{rupees(receipt.amount)} · {paymentNames[receipt.method]} · {paymentStatusLabel(receipt)}</p>
        <Link href={receiptPath(booking)} className="text-link">View receipt<span className="sr-only"> for {receipt.reference}</span></Link>
      </article>;
    })}
  </div>;
}
