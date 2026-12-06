import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { getEnvConfig, getJwtSecret } from "../config/env.js";
import { createUserRecord, findUserByEmail, findUserById } from "../utils/dataStore.js";

const VALID_CITIES = new Set([
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
]);

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    city: user.city,
    preferredLang: user.preferredLang,
    verifiedProvider: Boolean(user.verifiedProvider),
    cnicVerified: Boolean(user.cnicVerified),
    documentUrl: user.documentUrl || "",
  };
}

function issueToken(user) {
  const { jwtExpiresIn } = getEnvConfig();
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: jwtExpiresIn }
  );
}

export async function register(req, res) {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const role = req.body?.role === "provider" ? "provider" : "customer";
    const city = VALID_CITIES.has(req.body?.city) ? req.body.city : "Lahore";
    const preferredLang = req.body?.preferredLang === "ur" ? "ur" : "en";

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ error: "Please provide a valid full name" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please provide a valid email address" });
    }
    if (phone.length < 7 || phone.length > 24) {
      return res.status(400).json({ error: "Please provide a valid Pakistani phone number" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await createUserRecord({
      name,
      email,
      phone,
      passwordHash,
      role,
      city,
      preferredLang,
      verifiedProvider: role === "provider",
      cnicVerified: false,
      documentUrl: "",
    });

    const token = issueToken(created);
    return res.status(201).json({
      token,
      user: sanitizeUser(created),
    });
  } catch (err) {
    console.error("[Sahulat Auth] Register error:", err.message);
    return res.status(500).json({ error: "Registration failed" });
  }
}

export async function login(req, res) {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = issueToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error("[Sahulat Auth] Login error:", err.message);
    return res.status(500).json({ error: "Sign in failed" });
  }
}

export async function getMe(req, res) {
  const user = await findUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  return res.json({ user: sanitizeUser(user) });
}
