import Image from "next/image";
import PageIntro from "@/components/PageIntro";
import Services from "@/components/Services";

export const metadata = { title: "Dining & Events" };

export default function ServicesPage() {
  return <>
    <PageIntro label="Dining & events" title="Our services">Visit our restaurant or talk to our team about a family celebration, wedding or conference.</PageIntro>
    <section className="section"><div className="shell">
      <div className="gallery-banner">
        <div><Image src="/images/hall.jpg" fill sizes="55vw" alt="Indoor function hall" /></div>
        <div><Image src="/images/exterior.jpg" fill sizes="45vw" alt="Outdoor event setup at night" /></div>
      </div>
      <Services full />
    </div></section>
  </>;
}
