import Link from "next/link";
import { BedDouble, Clock, MapPin, Phone, Wallet } from "lucide-react";
import Hero from "@/components/Hero";
import RoomList from "@/components/RoomList";
import Services from "@/components/Services";
import { hotel } from "@/lib/hotel";
import { razorpayReady } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

const details = [
  [MapPin, "Basti, Uttar Pradesh", "Near the NH-27 toll plaza"],
  [BedDouble, "AC & Non-AC rooms", "Choose a room for your stay"],
  [Clock, "24-hour reception", "Call us any time"],
];

export default function Home() {
  const payment = razorpayReady()
    ? [Wallet, "Flexible payment", "Pay online or at reception"]
    : [Wallet, "Pay at Counter", "Pay directly at reception"];
  return (
    <>
      <Hero />
      <div className="hotel-details"><div className="shell detail-grid">
        {[...details, payment].map(([Icon, title, caption]) => <div key={title} className="hotel-detail">
          <Icon size={24} strokeWidth={1.6} /><div><strong>{title}</strong><small>{caption}</small></div>
        </div>)}
      </div></div>
      <section className="section">
        <div className="shell">
          <header className="section-heading">
            <div><p className="eyebrow">Stay with us</p><h2>Our rooms</h2><p>Choose an AC or Non-AC room for your stay in Basti.</p></div>
            <Link href="/rooms" className="button button-outline">View rooms</Link>
          </header>
          <RoomList />
        </div>
      </section>
      <Services />
      <section className="section location-section"><div className="shell section-heading">
        <div><p className="eyebrow">Visit us</p><h2>Find us in Basti</h2><p>{hotel.address}</p></div>
        <div className="actions"><a className="button button-outline" href={hotel.map}><MapPin size={18} /> Get directions</a><a className="button button-dark" href={"tel:+91" + hotel.phones[0]}><Phone size={17} /> Call reception</a></div>
      </div></section>
    </>
  );
}
