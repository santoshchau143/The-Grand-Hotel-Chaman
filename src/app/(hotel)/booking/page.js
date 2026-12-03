import BookingForm from "@/components/BookingForm";
import PageIntro from "@/components/PageIntro";
import { roomTypes } from "@/lib/hotel";
import { guestPage } from "@/lib/guests";

export const metadata = { title: "Book Your Stay" };

export default async function BookingPage({ searchParams }) {
  const { type } = await searchParams;
  const roomType = roomTypes.includes(type) ? type : "";
  const path = roomType ? "/booking?type=" + encodeURIComponent(roomType) : "/booking";
  const guest = await guestPage(path);
  return <>
    <PageIntro label="Reservations" title="Book your stay">Check room availability, enter your guest details and choose how you’d like to pay.</PageIntro>
    <section className="section"><div className="shell"><BookingForm initialType={roomType} guest={guest} /></div></section>
  </>;
}
