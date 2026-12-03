import RoomCard from "./RoomCard";
import { roomTypes } from "@/lib/hotel";
import { publicRooms } from "@/lib/rooms";

export default async function RoomList() {
  const rooms = await publicRooms().catch(() => []);
  return <div className="room-grid">{roomTypes.map((type) => (
    <RoomCard key={type} type={type} room={rooms.find((room) => room.type === type)} />
  ))}</div>;
}
