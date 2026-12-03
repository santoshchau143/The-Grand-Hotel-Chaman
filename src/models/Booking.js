import mongoose from "mongoose";

const schema = new mongoose.Schema({
  requestKey: { type: String, required: true, unique: true, select: false },
  token: { type: String, required: true, unique: true, select: false },
  fingerprint: { type: String, required: true, select: false },
  guestAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Guest" },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  roomNumber: String,
  roomType: String,
  price: Number,
  amount: Number,
  guests: Number,
  checkIn: String,
  checkOut: String,
  notes: String,
  method: { type: String, enum: ["counter", "upi", "netbanking"], required: true },
  status: { type: String, enum: ["Pending", "Confirmed", "Cancelled"], default: "Pending" },
  paymentStatus: { type: String, enum: ["Unpaid", "Paid", "Failed", "Refund required", "Refunded"], default: "Unpaid" },
  holdUntil: Date,
  releasedAt: Date,
  orderId: { type: String, unique: true, sparse: true },
  orderClaim: Date,
  orderClaimId: String,
  paymentId: String,
}, { timestamps: true });

schema.index({ room: 1, status: 1, checkIn: 1, checkOut: 1 });
schema.index({ guestAccount: 1, createdAt: -1, _id: -1 });

export default mongoose.models.Booking || mongoose.model("Booking", schema);
