import Enquiry from "@/models/Enquiry";
import { services } from "@/lib/hotel";
import { dateField } from "@/lib/dates";
import { api, field, json, phone, RequestError } from "@/lib/http";
import { connectDB } from "@/lib/mongodb";

export const POST = api(async (request) => {
  const body = await json(request);
  if (!services.some(({ name }) => name === body.eventType && name !== "Restaurant")) {
    throw new RequestError("Choose an event type.");
  }
  const data = {
    name: field(body.name, "full name", 100),
    phone: phone(body.phone),
    eventType: body.eventType,
    eventDate: dateField(body.eventDate, "event date"),
    message: field(body.message, "message", 1500, false),
  };
  await connectDB();
  await Enquiry.create(data);
  return { success: true };
});
