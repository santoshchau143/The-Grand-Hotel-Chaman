import mongoose from "mongoose";

const schema = new mongoose.Schema({
  guestAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Guest" },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  eventType: { type: String, required: true },
  eventDate: { type: String, required: true },
  message: String,
  responseNote: String,
  respondedAt: Date,
  respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  staffNotificationAt: Date,
}, { timestamps: true });

schema.index({ staffNotificationAt: -1 }, { sparse: true });

export default mongoose.models.Enquiry || mongoose.model("Enquiry", schema);
