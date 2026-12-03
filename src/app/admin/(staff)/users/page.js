import { Pager } from "@/components/AdminTables";
import { staffList } from "@/lib/admin-data";
import { datesLabel } from "@/lib/hotel";

export const metadata = { title: "Registered Guests" };

export default async function RegisteredGuestsPage({ searchParams }) {
  const { page } = await searchParams;
  const { rows, ...pagination } = await staffList("users", page);
  return <>
    <h1>Registered guests</h1>
    {rows.length ? <div className="table-wrap"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Mobile number</th><th>Registered</th></tr></thead>
      <tbody>{rows.map(({ _id, name, email, phone, createdAt }) => <tr key={String(_id)}>
        <td>{name}</td><td>{email}</td><td>{phone || "—"}</td><td>{createdAt ? datesLabel(createdAt) : "—"}</td>
      </tr>)}</tbody>
    </table></div> : <p className="panel">There are no registered guests yet.</p>}
    <Pager {...pagination} />
  </>;
}
