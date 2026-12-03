import Enquiry from "@/models/Enquiry";
import { requireAdmin } from "@/lib/auth";
import { api, field, json, objectId, RequestError } from "@/lib/http";
import { connectDB } from "@/lib/mongodb";

export const PATCH = api(async (request, { params }) => {
  const respondedBy = await requireAdmin();
  const id = objectId((await params).id);
  const responseNote = field((await json(request)).responseNote, "response summary", 1000);
  await connectDB();
  const result = await Enquiry.updateOne({ _id: id, respondedAt: null }, {
    $set: { responseNote, respondedAt: new Date(), respondedBy },
  });
  if (!result.matchedCount) {
    if (!await Enquiry.exists({ _id: id })) throw new RequestError("Enquiry not found.", 404);
    throw new RequestError("A response has already been recorded for this enquiry.", 409);
  }
  return { success: true };
});
