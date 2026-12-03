import mongoose from "mongoose";

const schema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  eventType: { type: String, required: true },
  eventDate: { type: String, required: true },
  message: String,
}, { timestamps: true });

export default mongoose.models.Enquiry || mongoose.model("Enquiry", schema);
