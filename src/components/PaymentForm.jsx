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
  ["counter", Wallet, "Confirm your booking and pay at reception"],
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
  const draft = draftState.data;
  const rooms = draft?.rooms ?? (draft?.room ? [draft.room] : []);
  const activePayment = draft?.attempt;
  const draftKey = bookingDraft(guestId);

  useEffect(() => {
    let current = true;
    Promise.resolve().then(() => {
      if (!current) return;
      try {
        const data = JSON.parse(sessionStorage.getItem(draftKey));
        setDraft({ data });
        if (data?.attempt?.method) setMethod(data.attempt.method);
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

  function saveDraft(data) {
    sessionStorage.setItem(draftKey, JSON.stringify(data));
    setDraft({ data });
  }

  async function submit(event) {
    event.preventDefault();
    const { checkIn, checkOut, guests, name, phone, notes } = draft;
    setBusy(true);
    setError("");
    let checkoutOpened = false;
    try {
      if (activePayment?.verificationPending) return finish(activePayment.receipt);
      const paymentMethod = method;
      const previous = activePayment?.method === paymentMethod ? activePayment : null;
      const legacyRequestKey = activePayment ? undefined : draft.requestKeys?.[paymentMethod];
      const requestKey = previous?.requestKey ?? legacyRequestKey ?? crypto.randomUUID();
      const checkoutKey = draft.checkoutKey ?? crypto.randomUUID();
      const saved = { ...draft, checkoutKey, attempt: previous ?? { method: paymentMethod, requestKey } };
      if (paymentMethod !== "counter") await loadRazorpay();
      saveDraft(saved);
      const payload = {
        checkIn, checkOut, guests, name, phone, notes, requestKey, checkoutKey,
        rooms: rooms.map((room) => ({ id: room._id, expectedPrice: room.price })), method: paymentMethod,
        previousRequestKey: draft.requestKeys?.upi ?? draft.requestKeys?.netbanking,
      };
      if (paymentMethod === "counter") {
        return finish((await requestJSON("/api/bookings", payload)).receipt);
      }
      const order = await requestJSON("/api/payment/create-order", payload);
      if (order.complete) return finish(order.receipt);
      const opened = { ...saved, attempt: { ...saved.attempt, receipt: order.receipt, amount: order.amount } };
      saveDraft(opened);

      const checkout = new window.Razorpay({
        key: order.key,
        order_id: order.orderId,
        name: "The Grand Hotel Chaman",
        description: rooms.length === 1 ? rooms[0].type + " reservation" : `${rooms.length}-room reservation`,
        amount: order.amount,
        timeout: order.timeout,
        currency: "INR",
        prefill: { name, contact: phone },
        theme: { color: "#22201c" },
        config: { display: {
          blocks: { selected: { name: paymentNames[paymentMethod], instruments: [{ method: paymentMethod }] } },
          sequence: ["block.selected"],
          preferences: { show_default_blocks: false },
        } },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (result) => {
          const pending = { ...opened, attempt: { ...opened.attempt, verificationPending: true } };
          try {
            saveDraft(pending);
            finish((await requestJSON("/api/payment/verify", result)).receipt);
          } catch {
            setDraft({ data: pending });
            setError("Payment was submitted. Open your receipt to check its verification status before trying another payment.");
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.on("payment.failed", () => setError("Payment failed. Retry in Razorpay, or close it to choose another payment method."));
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
  if (!rooms.length) return <div className="panel form-stack"><h2>Choose your rooms first</h2><p>Enter your stay dates and guest details to start checkout.</p><Link className="button button-dark form-button" href="/booking">Find rooms</Link></div>;

  const nights = (Date.parse(draft.checkOut) - Date.parse(draft.checkIn)) / nightMs;
  const nightlyRate = rooms.reduce((total, room) => total + room.price, 0);
  const amount = activePayment?.amount ?? nightlyRate * nights;
  const includesDemo = rooms.some((room) => room.demo);
  const unavailable = !onlineAvailable || includesDemo;

  return <div className="booking-grid">
    <form className="panel form-stack" onSubmit={submit}>
      <div className="form-heading"><Wallet size={23} /><h2>Payment method</h2></div>
      <fieldset className="choice-list" disabled={busy || activePayment?.verificationPending}>
        <legend className="sr-only">Payment method</legend>
        {methods.map(([value, Icon, description]) => (
          <label className="choice payment-choice" key={value}>
            <input type="radio" name="method" checked={method === value} value={value} disabled={value !== "counter" && unavailable} onChange={() => { setMethod(value); setError(""); }} />
            <Icon size={21} />
            <span><strong>{paymentNames[value]}</strong><small>{description}</small></span>
          </label>
        ))}
      </fieldset>
      {unavailable && <p className="notice">{includesDemo ? "Your selection includes a sample room. Pay at Counter is available." : "Online payments are currently unavailable. Pay at Counter is available."}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="button button-dark form-button" disabled={busy}>
        {busy ? "Please wait…" : activePayment?.verificationPending ? "View payment status" : method === "counter" ? "Confirm booking" : "Pay " + rupees(amount) + " via Razorpay"}
      </button>
      {activePayment?.receipt && !activePayment.verificationPending && <Link href={activePayment.receipt} className="text-link">View payment status</Link>}
      {!busy && !activePayment?.verificationPending && <Link href="/booking" className="text-link">Return to room availability</Link>}
      <p className="form-note"><LockKeyhole size={16} />{method === "counter" ? "Your payment will be due at reception." : "Secure checkout powered by Razorpay."}</p>
    </form>
    <aside className="panel stay-summary"><h2>Booking summary</h2>
      <dl className="summary-lines">
        <div><dt>Guest name</dt><dd>{draft.name}</dd></div>
        <div><dt>Phone</dt><dd>{draft.phone}</dd></div>
        {rooms.map((room) => <div key={room._id}><dt>{room.number ? `Room ${room.number}` : "Room"}</dt><dd>{room.type} · {rupees(room.price)} / night</dd></div>)}
        <div><dt>Check-in</dt><dd>{datesLabel(draft.checkIn)}</dd></div>
        <div><dt>Check-out</dt><dd>{datesLabel(draft.checkOut)}</dd></div>
        <div><dt>Guests</dt><dd>{draft.guests}</dd></div>
        <div><dt>{rooms.length > 1 ? "Combined nightly rate" : "Nightly rate"}</dt><dd>{rupees(nightlyRate)}</dd></div>
        <div><dt>Nights</dt><dd>{nights}</dd></div>
        <div className="summary-total"><dt>Stay total</dt><dd>{rupees(amount)}</dd></div>
      </dl>
    </aside>
  </div>;
}
