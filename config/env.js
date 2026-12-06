import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

// Auto-generate an ephemeral 512-bit secret at process boot if JWT_SECRET is omitted in .env
const EPHEMERAL_JWT_SECRET = crypto.randomBytes(64).toString("hex");

export function getJwtSecret() {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_JWT_SECRET;
}

export function hasCloudinaryConfig() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

export function getEnvConfig() {
  return {
    port: Number(process.env.PORT) || 5000,
    mongoUri: process.env.MONGODB_URI?.trim() || "",
    clientOrigin:
      process.env.CLIENT_URL?.trim() || process.env.CLIENT_ORIGIN?.trim() || "",
    adminBootstrapPassword: process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim() || "",
    jwtExpiresIn: "7d",
  };
}
