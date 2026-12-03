"use client";

import { Check, ChevronDown, Copy, Download, Printer, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

export function ReceiptReference({ reference }) {
  const text = useRef(null);
  const [message, setMessage] = useState("");
  const copied = message === "Booking reference copied.";

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(reference);
      setMessage("Booking reference copied.");
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(text.current);
      selection?.removeAllRanges();
      selection?.addRange(range);
      setMessage("Copy the selected booking reference.");
    }
  }

  const Icon = copied ? Check : Copy;
  return <div className="receipt-reference">
    <div><span>Booking reference</span><strong ref={text}>{reference}</strong></div>
    <button type="button" className="button button-outline receipt-actions" onClick={copyReference}>
      <Icon size={17} aria-hidden="true" /> {copied ? "Copied" : "Copy reference"}
    </button>
    <p className={copied || !message ? "sr-only" : "receipt-copy-feedback receipt-actions muted"} role="status">{message}</p>
  </div>;
}

export function ReceiptBreakdown({ charges }) {
  const [expanded, setExpanded] = useState(true);
  const id = useId();
  return <div className="receipt-breakdown">
    <button type="button" className="receipt-breakdown-toggle receipt-actions" aria-expanded={expanded}
      aria-controls={id} onClick={() => setExpanded((open) => !open)}>
      {expanded ? "Hide cost breakdown" : "Show cost breakdown"}
      <ChevronDown size={18} aria-hidden="true" />
    </button>
    <dl className="summary-lines receipt-breakdown-content" id={id} hidden={!expanded}>
      {charges.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </div>;
}

export default function ReceiptActions({ canRefresh, downloadHref }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [requestedRefresh, setRequestedRefresh] = useState(false);

  function refresh() {
    setRequestedRefresh(true);
    startRefresh(() => router.refresh());
  }

  return <div className="receipt-actions">
    <div className="actions">
      <a href={downloadHref} download className="button button-dark"><Download size={18} aria-hidden="true" /> Download receipt</a>
      <button type="button" className="button button-outline" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> Print receipt</button>
      {canRefresh && <button type="button" className="button button-outline" disabled={refreshing} onClick={refresh}>
        <RefreshCw size={17} className={refreshing ? "receipt-refreshing" : undefined} aria-hidden="true" />
        {refreshing ? "Refreshing…" : "Refresh status"}
      </button>}
    </div>
    {requestedRefresh && <p className="receipt-feedback muted" role="status">{refreshing ? "Checking the latest status…" : "Status refreshed."}</p>}
  </div>;
}
