import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/env.js";
import { findUserById } from "../utils/dataStore.js";

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: "Authentication token missing" });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: "Account not found" });
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      city: user.city,
      phone: user.phone,
      preferredLang: user.preferredLang,
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions for this action" });
    }
    return next();
  };
}
