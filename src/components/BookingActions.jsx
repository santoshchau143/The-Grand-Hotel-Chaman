"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { requestJSON } from "@/lib/client";

export default function BookingActions({ id, status, method, paymentStatus, released, orderId, paymentOnly = false, roomCount = 1 }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const choices = [];
  if (!paymentOnly && method === "counter" && status === "Pending") choices.push(["confirm", "Confirm"]);
  if (method === "counter" && status === "Confirmed" && paymentStatus === "Unpaid") choices.push(["paid", "Mark paid"]);
  if (!paymentOnly && status === "Confirmed" && !released) choices.push(["release", roomCount > 1 ? "Release all rooms" : "Mark room not booked"]);
  if (!paymentOnly && ["Pending", "Confirmed"].includes(status)) choices.push(["cancel", "Cancel booking"]);
  if (paymentStatus === "Refund required") choices.push(["refunded", "Record completed refund"]);
  if (paymentOnly && orderId && method !== "counter" && ["Unpaid", "Failed"].includes(paymentStatus)) {
    choices.push(["verify", "Verify with Razorpay"]);
  }

  async function update(action) {
    if (action === "cancel" && !window.confirm("Cancel this booking?")) return;
    if (action === "release" && !window.confirm(roomCount > 1 ? "Release all rooms in this booking?" : "Release this room so guests can book it again?")) return;
    if (action === "refunded" && !window.confirm("Has the guest already received the refund?")) return;
    setBusy(action);
    setError("");
    setMessage("");
    try {
      const result = await requestJSON("/api/bookings/" + id, { action }, "PATCH");
      setMessage(action === "verify" ? "Verified · " + result.paymentStatus : "Saved");
      router.refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  return <div className="row-actions">
    {choices.map(([action, label]) => <button className="button button-outline button-small" key={action} disabled={Boolean(busy)} onClick={() => update(action)}>{busy === action ? "Saving…" : label}</button>)}
    {error && <small className="error-text" role="alert">{error}</small>}
    {message && <small role="status">{message}</small>}
    {!choices.length && !message && "—"}
  </div>;
}
