import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";

export default function Hero() {
  return (
    <section className="hero">
      <Image src="/images/bed.jpg" fill sizes="100vw" preload alt="" className="hero-image" />
      <div className="shell hero-inner">
        <div className="hero-copy">
          <p className="eyebrow hero-kicker"><MapPin size={16} /> Basti, Uttar Pradesh</p>
          <h1>Experience comfort<br />&amp; <em>luxury.</em></h1>
          <p>Find a comfortable room, stop in for a meal, or bring everyone together for a celebration at The Grand Hotel Chaman.</p>
          <div className="actions">
            <Link href="/booking" className="button button-gold"><CalendarDays size={19} /> Book your room</Link>
            <Link href="/rooms" className="button button-light">Explore rooms</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
