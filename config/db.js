import mongoose from "mongoose";
import { getEnvConfig } from "./env.js";

let mongoConnected = false;

export async function connectDatabase() {
  const { mongoUri } = getEnvConfig();
  if (!mongoUri) {
    mongoConnected = false;
    return { connected: false, mode: "memory" };
  }

  try {
    if (mongoose.connection.readyState === 1) {
      mongoConnected = true;
      return { connected: true, mode: "mongodb" };
    }
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = true;
    return { connected: true, mode: "mongodb" };
  } catch (err) {
    console.warn("[Sahulat DB] MongoDB connection unavailable, falling back to in-memory store:", err.message);
    mongoConnected = false;
    return { connected: false, mode: "memory" };
  }
}

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}
