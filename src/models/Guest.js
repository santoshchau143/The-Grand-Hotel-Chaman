import mongoose from "mongoose";

const challenge = new mongoose.Schema({
  requestId: String,
  digest: String,
  expiresAt: Date,
  attempts: Number,
  sentAt: Date,
  windowStart: Date,
  sendCount: Number,
  phone: String,
  grantDigest: String,
  grantExpiresAt: Date,
}, { _id: false });

const schema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true, unique: true, sparse: true, match: /^[6-9]\d{9}$/ },
  passwordHash: { type: String, required: true, select: false },
  failedAttempts: { type: Number, default: 0 },
  attemptWindow: Date,
  sessionVersion: { type: Number, default: 0 },
  recoveryPhone: String,
  recoveryPhoneClaim: { type: String, unique: true, sparse: true, select: false },
  recoveryCodeDigests: { type: [String], default: undefined, select: false },
  passwordReset: { type: challenge, select: false },
  phoneVerification: { type: challenge, select: false },
}, { timestamps: true });

schema.index({ "passwordReset.requestId": 1 }, { sparse: true });
schema.index({ recoveryPhone: 1 }, { sparse: true });

export default mongoose.models.Guest || mongoose.model("Guest", schema);
