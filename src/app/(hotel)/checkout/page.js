import PageIntro from "@/components/PageIntro";
import PaymentForm from "@/components/PaymentForm";
import { razorpayReady } from "@/lib/razorpay";
import { guestPage } from "@/lib/guests";

export const metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { id } = await guestPage("/checkout");
  return <>
    <PageIntro label="Reservations" title="Checkout">Review your stay and choose a payment method.</PageIntro>
    <section className="section"><div className="shell"><PaymentForm onlineAvailable={razorpayReady()} guestId={id} /></div></section>
  </>;
}
