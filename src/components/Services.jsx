import Image from "next/image";
import Link from "next/link";
import { CakeSlice, Gem, HandHeart, Presentation, Utensils, Wine } from "lucide-react";
import { services } from "@/lib/hotel";

const icons = [Utensils, CakeSlice, Gem, Presentation, Wine, HandHeart];

export default function Services({ full = false }) {
  if (full) return (
    <div className="service-grid">
      {services.map((item, index) => {
        const Icon = icons[index];
        return <article key={item.name} className="service-card">
          <Icon size={27} strokeWidth={1.5} />
          <h2>{item.name}</h2>
          <p>{item.description}</p>
          <Link className="text-link" href={index ? "/contact?event=" + encodeURIComponent(item.name) + "#enquiry" : "/contact"}>
            {index ? "Enquire about this event" : "Contact the restaurant"}
          </Link>
        </article>;
      })}
    </div>
  );
  return (
    <section className="section event-section">
      <div className="shell event-feature">
        <div className="event-image"><Image src="/images/hall.jpg" alt="Event hall at The Grand Hotel Chaman" fill sizes="(max-width: 760px) 100vw, 560px" /></div>
        <div className="event-copy">
          <p className="eyebrow">Dining &amp; events</p>
          <h2>A place to come together</h2>
          <p>Join us for a meal or host your next celebration in Basti. Get in touch to discuss your event and preferred date.</p>
          <div className="service-tags">{services.map(({ name }) => <span key={name}>{name}</span>)}</div>
          <div className="actions"><Link className="button button-gold" href="/contact#enquiry">Enquire about an event</Link><Link className="text-link" href="/services">View all services</Link></div>
        </div>
      </div>
    </section>
  );
}
