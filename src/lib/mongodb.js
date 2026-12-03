import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri?.trim()) {
    console.error("MongoDB configuration error: MONGODB_URI is missing from the server environment.");
    throw new Error("MONGODB_URI is missing.");
  }
  const cache = globalThis.hotelMongo ??= {};
  cache.connection ??= mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  }).catch((error) => {
    cache.connection = undefined;
    console.error("MongoDB connection failed:", error.name);
    throw error;
  });
  return cache.connection;
}

export async function transaction(work) {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}
