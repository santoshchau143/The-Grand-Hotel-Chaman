"use client";

import { useState } from "react";
import { requestJSON, useHydrated } from "@/lib/client";
import PasswordField from "./PasswordField";

export default function GuestForm({ register, destination }) {
  const ready = useHydrated();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await requestJSON(register ? "/api/guest/register" : "/api/guest/login", input);
      window.location.assign(destination);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return <form className="form-stack" method="post" onSubmit={submit}>
    {register && <label>Full name<input name="name" autoComplete="name" maxLength={100} required /></label>}
    {register ? <>
      <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Indian mobile number<input name="phone" type="tel" autoComplete="tel" maxLength={22} placeholder="10-digit mobile number" required /></label>
    </> : <label>Email or mobile number<input name="identifier" autoComplete="username" autoCapitalize="none" maxLength={254} required /></label>}
    <PasswordField autoComplete={register ? "new-password" : "current-password"} newPassword={register} hint={register} />
    {register && <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" newPassword />}
    {error && <p className="notice error" role="alert">{error}</p>}
    <button className="button button-dark" disabled={!ready || busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
  </form>;
}
