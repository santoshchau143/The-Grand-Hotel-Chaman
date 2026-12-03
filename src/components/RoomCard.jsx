import Image from "next/image";
import Link from "next/link";
import { Snowflake, Users, Wind } from "lucide-react";
import { photos, rupees } from "@/lib/hotel";

const descriptions = {
  "AC Room": "An air-conditioned room for a comfortable rest after a day in Basti.",
  "Non-AC Room": "A simple, affordable room for an overnight stop or a longer visit.",
};

export default function RoomCard({ type, room }) {
  const Icon = type === "AC Room" ? Snowflake : Wind;
  return (
    <article className="room-card">
      <div className="room-image">
        <Image src={room?.image || photos[type]} alt="" fill sizes="(max-width: 760px) 100vw, 550px" />
      </div>
      <div className="room-copy">
        <div className="room-heading">
          <h3>{type}</h3>
          <span className="room-icon" aria-hidden><Icon size={21} /></span>
        </div>
        <p>{descriptions[type]}</p>
        {room && <p className="room-meta"><Users size={16} /> Up to {room.capacity} guests</p>}
        <div className="room-bottom">
          <span>{room ? <><strong>{rupees(room.price)}</strong> / night{room.demo && <small>Sample rate</small>}</> : "Check dates and rates"}</span>
          <Link href={"/booking?type=" + encodeURIComponent(type)} className="button button-outline">Check availability</Link>
        </div>
      </div>
    </article>
  );
}
