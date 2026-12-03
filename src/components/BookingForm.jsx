"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, CalendarDays, Users } from "lucide-react";
import { hotelToday, nextDay, nightMs, roomTypes, rupees } from "@/lib/hotel";
import { bookingDraft, requestJSON, useHydrated } from "@/lib/client";

function roomChoiceLabel({ number, type, demo }) {
  if (type !== "AC Room") return `Room ${number} · ${type}`;
  const demoNumber = demo && /^DEMO-AC(?:-(\d+))?$/.exec(number);
  return `AC Room ${demoNumber ? demoNumber[1] ?? "01" : number}`;
}

export default function BookingForm({ initialType, guest }) {
  const router = useRouter();
  const ready = useHydrated();
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [type, setType] = useState(initialType);
  const [rooms, setRooms] = useState(null);
  const [roomId, setRoomId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = hotelToday();
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / nightMs;
  const room = rooms?.find(({ _id }) => _id === roomId);

  function update(setter, value) {
    setter(value);
    setRooms(null);
    setRoomId("");
    setError("");
  }

  async function findRooms(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setRooms(null);
    setRoomId("");
    try {
      const query = new URLSearchParams({ checkIn, checkOut, guests });
      const result = await requestJSON("/api/rooms?" + query);
      const available = type ? result.rooms.filter((item) => item.type === type) : result.rooms;
      setRooms(available);
      if (available.length === 1) setRoomId(available[0]._id);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function continueToCheckout(event) {
    event.preventDefault();
    if (!room) return;
    const data = new FormData(event.currentTarget);
    try {
      sessionStorage.setItem(bookingDraft(guest.id), JSON.stringify({
        checkIn, checkOut, guests, room,
        name: data.get("name"), phone: data.get("phone"), notes: data.get("notes"),
      }));
      router.push("/checkout");
    } catch {
      setError("Your browser could not save the booking details. Check your browser settings or call reception.");
    }
  }

  return (
    <div className="booking-grid">
      <div className="form-stack">
        <form className="panel form-stack" onSubmit={findRooms}>
          <div className="form-heading"><CalendarDays size={23} /><h2>Stay details</h2></div>
          <fieldset disabled={busy} className="field-grid">
            <label>Check-in<input type="date" required min={today} value={checkIn} onChange={(e) => {
              update(setCheckIn, e.target.value);
              if (checkOut <= e.target.value) setCheckOut("");
            }} /></label>
            <label>Check-out<input type="date" required min={checkIn ? nextDay(checkIn) : nextDay(today)} value={checkOut} onChange={(e) => update(setCheckOut, e.target.value)} /></label>
            <label>Room type<select value={type} onChange={(e) => update(setType, e.target.value)}>
              <option value="">Any room type</option>{roomTypes.map((item) => <option key={item}>{item}</option>)}
            </select></label>
            <label>Number of guests<input type="number" min="1" max="20" required value={guests} onChange={(e) => update(setGuests, e.target.value === "" ? "" : Number(e.target.value))} /></label>
          </fieldset>
          <button className="button button-dark form-button" disabled={!ready || busy}>{busy ? "Checking rooms…" : "Check availability"}</button>
          {rooms?.length === 0 && <p className="notice" role="status">No rooms are available for this room type and guest count. Try another room type or call reception.</p>}
        </form>
        {rooms?.length > 0 && <form className="panel form-stack" method="post" onSubmit={continueToCheckout}>
          <div className="form-heading"><BedDouble size={23} /><h2>Choose a room</h2></div>
          <fieldset className="choice-list">
            <legend className="sr-only">Available rooms</legend>
            {rooms.map((item) => (
              <label className="choice" key={item._id}>
                <input type="radio" name="room" required value={item._id} checked={roomId === item._id} onChange={() => setRoomId(item._id)} />
                <span><strong>{roomChoiceLabel(item)}</strong><small>Up to {item.capacity} guests{item.demo ? " · Sample rate" : ""}</small></span>
                <span>{rupees(item.price)} / night</span>
              </label>
            ))}
          </fieldset>
          <div className="form-heading"><Users size={23} /><h2>Guest details</h2></div>
          <div className="field-grid">
            <label>Full name<input name="name" autoComplete="name" required minLength="2" maxLength="100" defaultValue={guest.name} /></label>
            <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength="22" placeholder="10-digit Indian mobile number" /></label>
            <label className="wide">Special request <small>(optional)</small><textarea name="notes" rows="3" maxLength="1000" /></label>
          </div>
          <button className="button button-dark form-button">Continue to checkout</button>
        </form>}
        {error && <p className="notice error" role="alert">{error}</p>}
      </div>
      <aside className="panel stay-summary">
        <h2>Your stay</h2>
        <p className="muted">Select your dates and room to see the total.</p>
        {room && <dl className="summary-lines">
          <div><dt>Room</dt><dd>{room.number} · {room.type}</dd></div>
          <div><dt>Nightly rate</dt><dd>{rupees(room.price)}</dd></div>
          <div><dt>Nights</dt><dd>{nights}</dd></div>
          <div className="summary-total"><dt>Estimated total</dt><dd>{rupees(room.price * nights)}</dd></div>
        </dl>}
      </aside>
    </div>
  );
}
