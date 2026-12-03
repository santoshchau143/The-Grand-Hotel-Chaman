import Link from "next/link";
import { BookingsTable } from "@/components/AdminTables";
import { dashboardData } from "@/lib/admin-data";
import { rupees } from "@/lib/hotel";

export const metadata = { title: "Hotel Dashboard" };

export default async function DashboardPage() {
  const data = await dashboardData();
  const metrics = [
    ["Total bookings", data.total],
    ["Pending bookings", data.pending],
    ["Online payments", rupees(data.online)],
    ["Counter payments received", rupees(data.counter)],
  ];
  return <>
    <h1>Hotel dashboard</h1>
    <div className="metric-grid">{metrics.map(([label, value]) => <div className="panel metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="admin-section-heading"><h2>Recent bookings</h2><Link className="text-link" href="/admin/bookings">View all bookings</Link></div>
    <BookingsTable bookings={data.bookings} />
  </>;
}
