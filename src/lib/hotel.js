export const hotel = {
  name: "The Grand Hotel Chaman",
  phones: ["7800062260", "9454363099"],
  address: "Beside L.N. TVS, Near Toll Plaza (NH-27), Madawa Nagar, Basti, Uttar Pradesh",
  map: "https://www.google.com/maps/search/?api=1&query=The+Grand+Hotel+Chaman+Basti+Uttar+Pradesh",
};

export const services = [
  { name: "Restaurant", description: "Stop by for a meal during your stay or while travelling through Basti." },
  { name: "Birthday Party", description: "Get together with friends and family to celebrate a birthday." },
  { name: "Engagement", description: "Bring both families together to celebrate your engagement." },
  { name: "Conference Hall", description: "Enquire about space for a meeting, presentation or business gathering." },
  { name: "Reception", description: "Host your wedding reception with family and friends." },
  { name: "Marriage Party", description: "Ask our team about hosting your wedding celebration." },
];

export const roomTypes = ["AC Room", "Non-AC Room"];
export const maxRoomsPerBooking = 5;
export const maxGuestsPerRoom = 20;
export const photos = { "AC Room": "/images/room-ac.jpg", "Non-AC Room": "/images/bed.jpg" };
export const paymentNames = { upi: "UPI", netbanking: "Net Banking", counter: "Pay at Counter" };
export const nightMs = 86_400_000;

export function hotelToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function datesLabel(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
  }).format(new Date(value));
}

export function rupees(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function nextDay(value) {
  const date = new Date(Date.parse(value) + nightMs);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "";
}
