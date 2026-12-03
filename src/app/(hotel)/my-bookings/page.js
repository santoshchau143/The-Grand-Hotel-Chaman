import Link from "next/link";
import GuestBookingList from "@/components/GuestBookingList";
import PageIntro from "@/components/PageIntro";
import Booking from "@/models/Booking";
import { guestPage } from "@/lib/guests";
import { guestBookings } from "@/lib/bookings";

export const metadata = { title: "My Bookings", robots: { index: false } };
const pageSize = 12;

export default async function BookingHistoryPage({ searchParams }) {
  const { id } = await guestPage("/my-bookings");
  const { page: requestedPage } = await searchParams;
  const filter = { guestAccount: id };
  const total = await Booking.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const requested = Number(requestedPage);
  const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
  const bookings = await guestBookings(id, pageSize, (page - 1) * pageSize);

  return <>
    <PageIntro label="Guest account" title="My bookings">Check the status of your reservations and open your receipts.</PageIntro>
    <section className="section"><div className="shell form-stack">
      <div className="guest-tools actions">
        <Link href="/booking" className="button button-dark">Book a room</Link>
        <Link href="/profile" className="button button-outline">My profile</Link>
        <Link href="/recovery-phone" className="button button-outline">Account phone</Link>
        <form action="/api/guest/logout" method="post"><button className="button button-outline">Sign out</button></form>
      </div>
      <GuestBookingList bookings={bookings} />
      {pages > 1 && <nav className="actions pager" aria-label="Booking history pages">
        {page > 1 && <Link className="button button-outline" href={"?page=" + (page - 1)}>Previous</Link>}
        <span>Page {page} of {pages}</span>
        {page < pages && <Link className="button button-outline" href={"?page=" + (page + 1)}>Next</Link>}
      </nav>}
    </div></section>
  </>;
}
