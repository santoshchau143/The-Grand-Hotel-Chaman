"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, LockKeyhole, Smartphone, Wallet } from "lucide-react";
import { datesLabel, nightMs, paymentNames, rupees } from "@/lib/hotel";
import { bookingDraft, requestJSON } from "@/lib/client";
import { accountLink } from "@/lib/guest-paths";

const methods = [
  ["upi", Smartphone, "Pay through a supported UPI app"],
  ["netbanking", Building2, "Pay through your bank with Razorpay"],
  ["counter", Wallet, "Request a booking and pay at reception"],
];

let checkoutScript;

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  checkoutScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      checkoutScript = undefined;
      reject(new Error("Razorpay could not load. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return checkoutScript;
}

export default function PaymentForm({ onlineAvailable, guestId }) {
  const router = useRouter();
  const [draftState, setDraft] = useState({ loading: true });
  const [method, setMethod] = useState("counter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activePayment, setActivePayment] = useState(null);
  const draft = draftState.data;
  const draftKey = bookingDraft(guestId);

  useEffect(() => {
    let current = true;
    Promise.resolve().then(() => {
      if (!current) return;
      try {
        setDraft({ data: JSON.parse(sessionStorage.getItem(draftKey)) });
      } catch {
        setDraft({});
      }
    });
    return () => { current = false; };
  }, [draftKey]);

  function finish(receipt) {
    sessionStorage.removeItem(draftKey);
    router.replace(receipt);
  }

  async function submit(event) {
    event.preventDefault();
    const { room, ...input } = draft;
    setBusy(true);
    setError("");
    let checkoutOpened = false;
    try {
      if (activePayment?.verificationPending) return finish(activePayment.receipt);
      const paymentMethod = activePayment?.method || method;
      const receiptKey = draft.requestKeys?.[paymentMethod] ?? crypto.randomUUID();
      const saved = { ...draft, requestKeys: { ...draft.requestKeys, [paymentMethod]: receiptKey } };
      sessionStorage.setItem(draftKey, JSON.stringify(saved));
      setDraft({ data: saved });
      const payload = { ...input, requestKey: receiptKey, room: room._id, expectedPrice: room.price, method: paymentMethod };
      if (paymentMethod === "counter") {
        return finish((await requestJSON("/api/bookings", payload)).receipt);
      }
      await loadRazorpay();
      const order = await requestJSON("/api/payment/create-order", payload);
      if (order.complete) return finish(order.receipt);
      setActivePayment({ method: paymentMethod, receipt: order.receipt, amount: order.amount });

      const checkout = new window.Razorpay({
        key: order.key,
        order_id: order.orderId,
        name: "The Grand Hotel Chaman",
        description: room.type + " reservation",
        amount: order.amount,
        timeout: order.timeout,
        currency: "INR",
        prefill: { name: input.name, contact: input.phone },
        theme: { color: "#22201c" },
        config: { display: {
          blocks: { selected: { name: paymentNames[paymentMethod], instruments: [{ method: paymentMethod }] } },
          sequence: ["block.selected"],
          preferences: { show_default_blocks: false },
        } },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (result) => {
          try {
            finish((await requestJSON("/api/payment/verify", result)).receipt);
          } catch {
            setActivePayment({ method: paymentMethod, receipt: order.receipt, amount: order.amount, verificationPending: true });
            setError("Payment was submitted. Open your receipt to check its verification status before trying another payment.");
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.on("payment.failed", () => setError("The payment attempt failed. You can retry while your checkout is open."));
      checkout.open();
      checkoutOpened = true;
    } catch (failure) {
      if (failure.status === 401) return window.location.assign(accountLink("/login", "/checkout"));
      setError(failure.message);
    } finally {
      if (!checkoutOpened) setBusy(false);
    }
  }

  if (draftState.loading) return <p className="panel" role="status">Loading your booking…</p>;
  if (!draft?.room) return <div className="panel form-stack"><h2>Choose a room first</h2><p>Enter your stay dates and guest details to start checkout.</p><Link className="button button-dark form-button" href="/booking">Book a room</Link></div>;

  const nights = (Date.parse(draft.checkOut) - Date.parse(draft.checkIn)) / nightMs;
  const amount = activePayment?.amount ?? draft.room.price * nights;
  const unavailable = !onlineAvailable || draft.room.demo;

  return <div className="booking-grid">
    <form className="panel form-stack" onSubmit={submit}>
      <div className="form-heading"><Wallet size={23} /><h2>Payment method</h2></div>
      <fieldset className="choice-list" disabled={busy || Boolean(activePayment)}>
        <legend className="sr-only">Payment method</legend>
        {methods.map(([value, Icon, description]) => (
          <label className="choice payment-choice" key={value}>
            <input type="radio" name="method" checked={method === value} value={value} disabled={value !== "counter" && unavailable} onChange={() => { setMethod(value); setError(""); }} />
            <Icon size={21} />
            <span><strong>{paymentNames[value]}</strong><small>{description}</small></span>
          </label>
        ))}
      </fieldset>
      {unavailable && <p className="notice">{draft.room.demo ? "This room has a sample price. Online payments are disabled for sample rooms." : "Online payments are currently unavailable. Pay at Counter is available."}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="button button-dark form-button" disabled={busy}>
        {busy ? "Please wait…" : activePayment?.verificationPending ? "View payment status" : method === "counter" ? "Request booking" : "Pay " + rupees(amount) + " via Razorpay"}
      </button>
      {activePayment && !activePayment.verificationPending && <Link href={activePayment.receipt} className="text-link">View receipt or payment status</Link>}
      {error && !activePayment && <Link href="/booking" className="text-link">Return to room availability</Link>}
      <p className="form-note"><LockKeyhole size={16} />{method === "counter" ? "Reception will review your request before confirming your stay." : "Secure checkout powered by Razorpay."}</p>
    </form>
    <aside className="panel stay-summary"><h2>Booking summary</h2>
      <dl className="summary-lines">
        <div><dt>Room</dt><dd>{draft.room.number && <>{draft.room.number} · </>}{draft.room.type}</dd></div>
        <div><dt>Check-in</dt><dd>{datesLabel(draft.checkIn)}</dd></div>
        <div><dt>Check-out</dt><dd>{datesLabel(draft.checkOut)}</dd></div>
        <div><dt>Guests</dt><dd>{draft.guests}</dd></div>
        <div><dt>Nightly rate</dt><dd>{rupees(draft.room.price)}</dd></div>
        <div><dt>Nights</dt><dd>{nights}</dd></div>
        <div className="summary-total"><dt>Stay total</dt><dd>{rupees(amount)}</dd></div>
      </dl>
    </aside>
  </div>;
}
