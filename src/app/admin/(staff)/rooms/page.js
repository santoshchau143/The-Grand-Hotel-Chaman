import { Pager } from "@/components/AdminTables";
import RoomEditor from "@/components/RoomEditor";
import { staffList } from "@/lib/admin-data";
import { rupees } from "@/lib/hotel";

export const metadata = { title: "Manage Rooms" };

export default async function AdminRoomsPage({ searchParams }) {
  const { page } = await searchParams;
  const data = await staffList("rooms", page);
  return <>
    <h1>Rooms</h1>
    <details className="panel admin-room"><summary>Add a room</summary><RoomEditor /></details>
    <h2>Room inventory</h2>
    {!data.rows.length && <p className="panel">There are no rooms yet. Add a room to open bookings.</p>}
    {data.rows.map(({ _id, number, type, price, capacity, image, active, demo, booked }) => (
      <details className="panel admin-room" key={String(_id)}>
        <summary><span>Room {number} · {type}</span><small>{booked ? "Booked" : "Not booked"} · {rupees(price)} / night · {active ? "Visible" : "Hidden"}{demo ? " · Sample rate" : ""}</small></summary>
        <RoomEditor room={{ id: String(_id), number, type, price, capacity, image, active, demo }} />
      </details>
    ))}
    <Pager {...data} />
  </>;
}
