"use client";

import { useState } from "react";
import { CalendarHeart } from "lucide-react";
import { hotelToday, services } from "@/lib/hotel";
import { requestJSON, useHydrated } from "@/lib/client";

const events = services.filter(({ name }) => name !== "Restaurant");

export default function EnquiryForm({ initialEvent }) {
  const ready = useHydrated();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({});

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus({});
    try {
      await requestJSON("/api/enquiries", Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus({ success: "Your enquiry was sent. Our team will contact you to discuss your event." });
    } catch (failure) {
      setStatus({ error: failure.message });
    } finally {
      setBusy(false);
    }
  }

  return <form id="enquiry" className="panel form-stack" method="post" onSubmit={submit}>
    <div className="form-heading"><CalendarHeart size={23} /><h2>Event enquiry</h2></div>
    <div className="field-grid">
      <label>Full name<input name="name" autoComplete="name" required maxLength="100" /></label>
      <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength="22" /></label>
      <label>Event type<select name="eventType" defaultValue={events.some(({ name }) => name === initialEvent) ? initialEvent : ""} required>
        <option value="" disabled>Choose an event</option>{events.map(({ name }) => <option key={name}>{name}</option>)}
      </select></label>
      <label>Preferred date<input name="eventDate" type="date" min={hotelToday()} required /></label>
      <label className="wide">Tell us about your event <small>(optional)</small><textarea name="message" rows="5" maxLength="1500" /></label>
    </div>
    <button className="button button-dark form-button" disabled={!ready || busy}>{busy ? "Sending…" : "Send enquiry"}</button>
    {status.success && <p className="notice success" role="status">{status.success}</p>}
    {status.error && <p className="notice error" role="alert">{status.error}</p>}
  </form>;
}
