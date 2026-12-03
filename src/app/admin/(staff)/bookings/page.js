import { BookingsTable, Pager } from "@/components/AdminTables";
import { staffList } from "@/lib/admin-data";

export const metadata = { title: "Manage Bookings" };

export default async function BookingsPage({ searchParams }) {
  const { page } = await searchParams;
  const data = await staffList("bookings", page);
  return <><h1>Bookings</h1><BookingsTable bookings={data.rows} editable /><Pager {...data} /></>;
}
