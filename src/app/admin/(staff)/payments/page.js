import { Pager, PaymentsTable } from "@/components/AdminTables";
import { staffList } from "@/lib/admin-data";

export const metadata = { title: "Manage Payments" };

export default async function PaymentsPage({ searchParams }) {
  const { page } = await searchParams;
  const data = await staffList("payments", page);
  return <><h1>Payments</h1><PaymentsTable rows={data.rows} /><Pager {...data} /></>;
}
