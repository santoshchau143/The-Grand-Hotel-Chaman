import Enquiry from "@/models/Enquiry";
import { services } from "@/lib/hotel";
import { dateField } from "@/lib/dates";
import { api, field, json, phone, RequestError } from "@/lib/http";
import { connectDB } from "@/lib/mongodb";
import { requireGuest } from "@/lib/guests";

export const POST = api(async (request) => {
  const { id } = await requireGuest();
  const body = await json(request);
  if (!services.some(({ name }) => name === body.eventType)) {
    throw new RequestError("Choose a hotel service.");
  }
  const data = {
    name: field(body.name, "full name", 100),
    phone: phone(body.phone),
    eventType: body.eventType,
    eventDate: dateField(body.eventDate, "event date"),
    message: field(body.message, "message", 1500, false),
  };
  await connectDB();
  await Enquiry.create({ ...data, guestAccount: id, staffNotificationAt: new Date() });
  return { success: true };
});
