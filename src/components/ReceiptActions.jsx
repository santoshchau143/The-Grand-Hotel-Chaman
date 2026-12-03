"use client";

import { Printer, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ReceiptActions({ pending }) {
  const router = useRouter();
  return <div className="actions receipt-actions">
    {pending && <button className="button button-dark" onClick={() => router.refresh()}><RefreshCw size={17} /> Refresh status</button>}
    <button className="button button-outline" onClick={() => window.print()}><Printer size={18} /> Print receipt</button>
  </div>;
}
