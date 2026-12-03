"use client";

import { useState } from "react";
import PasswordField from "./PasswordField";
import { requestJSON, useHydrated } from "@/lib/client";

export default function SignInPhoneForm({ initialPhone, endpoint }) {
  const ready = useHydrated();
  const [number, setNumber] = useState(initialPhone ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(null);
    try {
      const result = await requestJSON(endpoint, Object.fromEntries(new FormData(form)), "PATCH");
      setNumber(result.phone);
      form.reset();
      setMessage({ text: "Your mobile number is saved. You can now use it to sign in." });
    } catch (failure) {
      setMessage({ text: failure.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-stack" method="post" onSubmit={submit}>
    <label>Indian mobile number<input name="phone" type="tel" autoComplete="tel" maxLength={22} value={number} onChange={(event) => setNumber(event.target.value)} required /></label>
    <PasswordField label="Current password" />
    {message && <p className={"notice " + (message.error ? "error" : "success")} role={message.error ? "alert" : "status"}>{message.text}</p>}
    <button className="button button-dark form-button" disabled={!ready || busy}>{busy ? "Saving…" : "Save sign-in number"}</button>
  </form>;
}
