import { hotelToday, nightMs } from "./hotel.js";
import { RequestError } from "./http.js";

export function dateField(value, label) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RequestError("Choose a valid " + label + ".");
  }
  const date = new Date(value);
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value || value < hotelToday()) {
    throw new RequestError("Choose a valid " + label + " today or later.");
  }
  return value;
}

export function stayDates(input) {
  const checkIn = dateField(input.checkIn, "check-in date");
  const checkOut = dateField(input.checkOut, "check-out date");
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / nightMs;
  if (nights < 1 || nights > 60) throw new RequestError("Choose a stay of 1 to 60 nights.");
  return { checkIn, checkOut, nights };
}
