import { EnquiriesTable, Pager } from "@/components/AdminTables";
import { staffList } from "@/lib/admin-data";

export const metadata = { title: "Service Enquiries" };

export default async function EnquiriesPage({ searchParams }) {
  const { page } = await searchParams;
  const data = await staffList("enquiries", page);
  return <><h1>Service enquiries</h1><EnquiriesTable rows={data.rows} /><Pager {...data} /></>;
}
