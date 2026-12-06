import cors from "cors";
import express from "express";
import { getEnvConfig } from "./config/env.js";
import authRoutes from "./routes/authRoutes.js";
import billRoutes from "./routes/billRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import { ensureSeedData } from "./utils/dataStore.js";

export function createApiRouter() {
  const api = express.Router();

  api.use(express.json({ limit: "2mb" }));
  api.use(express.urlencoded({ extended: true }));

  api.get("/health", async (_req, res) => {
    await ensureSeedData();
    res.json({ status: "ok", service: "sahulat-api" });
  });

  api.use("/auth", authRoutes);
  api.use("/services", serviceRoutes);
  api.use("/bookings", bookingRoutes);
  api.use("/bills", billRoutes);
  api.use("/uploads", uploadRoutes);

  api.use((_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });

  return api;
}

export function createBackendApp() {
  const app = express();
  const { clientOrigin } = getEnvConfig();

  const allowedOrigins = clientOrigin
    ? clientOrigin.split(",").map((o) => o.trim()).filter(Boolean)
    : [];

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Origin not permitted by CORS"));
      },
      credentials: true,
    })
  );

  app.use("/api", createApiRouter());
  return app;
}
