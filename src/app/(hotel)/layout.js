import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { currentGuest } from "@/lib/guests";

export default async function HotelLayout({ children }) {
  return <><Navbar signedIn={Boolean(await currentGuest())} /><main id="main-content">{children}</main><Footer /></>;
}
