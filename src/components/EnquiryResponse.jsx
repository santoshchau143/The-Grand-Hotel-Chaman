"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { requestJSON } from "@/lib/client";

export default function EnquiryResponse({ id }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const responseNote = new FormData(event.currentTarget).get("responseNote");
    setBusy(true);
    setError("");
    try {
      await requestJSON("/api/admin/enquiries/" + id, { responseNote }, "PATCH");
      router.refresh();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
      if (failure.status === 409) router.refresh();
    }
  }

  return <details>
    <summary>Record response</summary>
    <form className="form-stack" onSubmit={submit}>
      <label>Response summary<textarea name="responseNote" rows={3} maxLength={1000} required /></label>
      <button className="button button-outline button-small" disabled={busy}>{busy ? "Saving…" : "Save response"}</button>
      {error && <p className="notice error" role="alert">{error}</p>}
    </form>
  </details>;
}
