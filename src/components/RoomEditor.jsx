"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { roomTypes } from "@/lib/hotel";
import { requestJSON } from "@/lib/client";

const images = [
  ["/images/room-ac.jpg", "Room photo 1"],
  ["/images/room-standard.jpg", "Room photo 2"],
  ["/images/bed.jpg", "Bedroom detail"],
];

export default function RoomEditor({ room }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setDone(false);
    try {
      await requestJSON(room ? "/api/rooms/" + room.id : "/api/rooms", {
        ...data,
        price: Math.round(Number(data.price) * 100),
        capacity: Number(data.capacity),
        active: data.active === "on",
        demo: data.demo === "on",
      }, room ? "PATCH" : "POST");
      if (!room) form.reset();
      setDone(true);
      router.refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-stack room-editor" onSubmit={submit}>
    <div className="field-grid">
      <label>Room number<input name="number" required maxLength="30" defaultValue={room?.number} /></label>
      <label>Room type<select name="type" defaultValue={room?.type || roomTypes[0]}>{roomTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
      <label>Price in rupees per night<input name="price" type="number" min="1" max="100000" step=".01" required defaultValue={room ? room.price / 100 : ""} /></label>
      <label>Guest capacity<input name="capacity" type="number" min="1" max="20" required defaultValue={room?.capacity ?? 2} /></label>
      <label className="wide">Room photo<select name="image" defaultValue={room?.image || ""}>
        <option value="">Default photo for room type</option>
        {images.map(([src, label]) => <option value={src} key={src}>{label}</option>)}
      </select></label>
    </div>
    <div className="actions">
      <label className="check-label"><input type="checkbox" name="active" defaultChecked={room?.active ?? true} /> Visible for booking</label>
      <label className="check-label"><input type="checkbox" name="demo" defaultChecked={room?.demo ?? false} /> Sample rate</label>
    </div>
    <button className="button button-dark form-button" disabled={busy}>{busy ? "Saving…" : room ? "Save room" : "Add room"}</button>
    {error && <p className="notice error" role="alert">{error}</p>}
    {done && <p className="notice success" role="status">Room saved.</p>}
  </form>;
}
