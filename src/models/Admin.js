import mongoose from "mongoose";

const schema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true, unique: true, sparse: true, match: /^[6-9]\d{9}$/ },
  passwordHash: { type: String, required: true, select: false },
  failedAttempts: { type: Number, default: 0 },
  attemptWindow: Date,
}, { timestamps: true });

export default mongoose.models.Admin || mongoose.model("Admin", schema);
