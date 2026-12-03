"use client";

import Link from "next/link";
import { useState } from "react";
import PasswordField from "./PasswordField";
import { requestJSON, useHydrated } from "@/lib/client";

const endpoint = "/api/guest/password-reset";
const methods = { request: "POST", verify: "PATCH", password: "PUT" };
const labels = { request: "Send OTP", verify: "Verify OTP", password: "Reset password" };

export default function PasswordResetForm({ channels, loginHref }) {
  const ready = useHydrated();
  const [step, setStep] = useState("request");
  const [identifier, setIdentifier] = useState("");
  const [requestId, setRequestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const contactLabel = channels.email && channels.sms ? "Email or verified mobile number"
    : channels.email ? "Account email" : "Verified mobile number";

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await requestJSON(endpoint, { ...data, requestId }, methods[step]);
      if (step === "request") {
        setRequestId(response.requestId);
        setStep("verify");
      } else {
        setStep(step === "verify" ? "password" : "done");
      }
    } catch (failure) {
      if (step === "password" && failure.status === 401) startOver();
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    setStep("request");
    setRequestId("");
    setError("");
  }

  if (step === "done") return <div className="form-stack">
    <p className="notice success" role="status">Your password was reset. Sign in with your new password.</p>
    <Link className="button button-dark" href={loginHref}>Sign in</Link>
  </div>;

  return <form className="form-stack" method="post" onSubmit={submit} key={step}>
    {step === "request" && <label>{contactLabel}
      <input name="identifier" type={channels.email && channels.sms ? "text" : channels.email ? "email" : "tel"}
        autoComplete="username" autoCapitalize="none" maxLength={254} value={identifier}
        onChange={(event) => setIdentifier(event.target.value)} required />
    </label>}
    {step === "verify" && <>
      <p className="notice" role="status">If that contact is linked to a guest account, you’ll receive a six-digit code. Enter it within 10 minutes.</p>
      <label>One-time code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></label>
    </>}
    {step === "password" && <>
      <p className="notice success" role="status">Code verified. Choose a new password.</p>
      <PasswordField label="New password" autoComplete="new-password" newPassword hint />
      <PasswordField label="Confirm new password" name="confirmPassword" autoComplete="new-password" newPassword />
    </>}
    {error && <p className="notice error" role="alert">{error}</p>}
    <button className="button button-dark" disabled={!ready || busy}>{busy ? "Please wait…" : labels[step]}</button>
    {step === "verify" && <button className="text-link form-button" type="button" disabled={busy} onClick={startOver}>Start over</button>}
  </form>;
}
