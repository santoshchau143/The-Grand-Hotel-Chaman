import mongoose from "mongoose";

export async function connectDB() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");
  const cache = globalThis.hotelMongo ??= {};
  cache.connection ??= mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  }).catch((error) => {
    cache.connection = undefined;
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
