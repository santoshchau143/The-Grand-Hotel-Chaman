import mongoose from "mongoose";
import { roomTypes } from "../lib/hotel.js";

const schema = new mongoose.Schema({
  number: { type: String, required: true, unique: true },
  type: { type: String, enum: roomTypes, required: true },
  price: { type: Number, required: true, min: 1 },
  capacity: { type: Number, required: true, min: 1 },
  image: { type: String, required: true },
  active: { type: Boolean, default: true },
  demo: { type: Boolean, default: false },
  reservationVersion: { type: Number, default: 0, select: false },
}, { timestamps: true });

export default mongoose.models.Room || mongoose.model("Room", schema);
