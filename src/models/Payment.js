import mongoose from "mongoose";

const schema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
  method: { type: String, required: true },
  status: { type: String, required: true },
  amount: { type: Number, required: true },
  orderId: String,
  paymentId: String,
}, { timestamps: true });

export default mongoose.models.Payment || mongoose.model("Payment", schema);
