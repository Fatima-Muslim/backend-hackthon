import bcrypt from "bcrypt";
import crypto from "crypto";
import { isMongoConnected } from "../config/db.js";
import { UserModel } from "../models/User.js";
import { ServiceModel } from "../models/Service.js";
import { BookingModel } from "../models/Booking.js";
import { BillPaymentModel } from "../models/BillPayment.js";
import { SEED_PROVIDERS, SEED_SERVICES } from "./seedData.js";

// In-memory store mirrors MongoDB collections when MONGODB_URI is not configured yet
const memoryStore = {
  users: [],
  services: [],
  bookings: [],
  bills: [],
  seeded: false,
};

function serializeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  plain.id = String(plain._id || plain.id);
  delete plain._id;
  delete plain.__v;
  return plain;
}

export async function ensureSeedData() {
  if (isMongoConnected()) {
    const count = await ServiceModel.countDocuments();
    if (count === 0) {
      const placeholderHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
      for (const p of SEED_PROVIDERS) {
        const exists = await UserModel.findOne({ email: p.email });
        if (!exists) {
          await UserModel.create({
            ...p,
            passwordHash: placeholderHash,
          });
        }
      }
      for (const s of SEED_SERVICES) {
        await ServiceModel.create(s);
      }
    }
    return;
  }

  if (!memoryStore.seeded) {
    const placeholderHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
    const now = new Date().toISOString();
    memoryStore.users = SEED_PROVIDERS.map((u) => ({
      ...u,
      passwordHash: placeholderHash,
      createdAt: now,
      updatedAt: now,
    }));
    memoryStore.services = SEED_SERVICES.map((s) => ({
      ...s,
      createdAt: now,
      updatedAt: now,
    }));
    memoryStore.seeded = true;
  }
}

export async function findUserByEmail(email) {
  await ensureSeedData();
  const normalized = String(email || "").trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.findOne({ email: normalized });
    return serializeDoc(doc);
  }
  return memoryStore.users.find((u) => u.email === normalized) || null;
}

export async function findUserById(id) {
  await ensureSeedData();
  const safeId = String(id || "");
  if (isMongoConnected()) {
    const doc = await UserModel.findById(safeId).catch(() => null);
    return serializeDoc(doc);
  }
  return memoryStore.users.find((u) => u.id === safeId) || null;
}

export async function createUserRecord(payload) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const doc = await UserModel.create(payload);
    return serializeDoc(doc);
  }
  const now = new Date().toISOString();
  const user = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    ...payload,
    verifiedProvider: payload.role === "provider",
    cnicVerified: false,
    documentUrl: payload.documentUrl || "",
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.users.push(user);
  return { ...user };
}

export async function updateUserDocument(userId, documentUrl) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const doc = await UserModel.findByIdAndUpdate(
      userId,
      { $set: { documentUrl, cnicVerified: true } },
      { new: true }
    );
    return serializeDoc(doc);
  }
  const user = memoryStore.users.find((u) => u.id === userId);
  if (!user) return null;
  user.documentUrl = documentUrl;
  user.cnicVerified = true;
  user.updatedAt = new Date().toISOString();
  return { ...user };
}

export async function queryServices({ category, city, search }) {
  await ensureSeedData();
  const cleanCat = typeof category === "string" && category !== "all" ? category : null;
  const cleanCity = typeof city === "string" && city !== "all" ? city : null;
  const cleanSearch = typeof search === "string" ? search.trim().toLowerCase() : "";

  if (isMongoConnected()) {
    const filter = { isActive: true };
    if (cleanCat) filter.category = cleanCat;
    if (cleanCity) filter.city = cleanCity;
    const docs = await ServiceModel.find(filter).sort({ rating: -1, reviewCount: -1 });
    const list = docs.map(serializeDoc);
    if (!cleanSearch) return list;
    return list.filter(
      (s) =>
        s.titleEn.toLowerCase().includes(cleanSearch) ||
        s.titleUr.includes(cleanSearch) ||
        s.providerName.toLowerCase().includes(cleanSearch) ||
        s.subCategoryEn.toLowerCase().includes(cleanSearch)
    );
  }

  return memoryStore.services
    .filter((s) => {
      if (!s.isActive) return false;
      if (cleanCat && s.category !== cleanCat) return false;
      if (cleanCity && s.city !== cleanCity) return false;
      if (cleanSearch) {
        const hay = `${s.titleEn} ${s.titleUr} ${s.providerName} ${s.subCategoryEn}`.toLowerCase();
        if (!hay.includes(cleanSearch)) return false;
      }
      return true;
    })
    .sort((a, b) => b.rating - a.rating);
}

export async function findServiceById(id) {
  await ensureSeedData();
  const safeId = String(id || "");
  if (isMongoConnected()) {
    const doc =
      (await ServiceModel.findById(safeId).catch(() => null)) ||
      (await ServiceModel.findOne({ id: safeId }).catch(() => null));
    return serializeDoc(doc);
  }
  return memoryStore.services.find((s) => s.id === safeId) || null;
}

export async function createServiceRecord(payload) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const doc = await ServiceModel.create(payload);
    return serializeDoc(doc);
  }
  const now = new Date().toISOString();
  const item = {
    id: `srv-${crypto.randomUUID().slice(0, 8)}`,
    rating: 5.0,
    reviewCount: 1,
    verifiedBadge: true,
    isActive: true,
    ...payload,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.services.unshift(item);
  return { ...item };
}

export async function createBookingRecord(payload) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const doc = await BookingModel.create(payload);
    return serializeDoc(doc);
  }
  const now = new Date().toISOString();
  const booking = {
    id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
    ...payload,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.bookings.unshift(booking);
  return { ...booking };
}

export async function queryUserBookings(user, sinceIso) {
  await ensureSeedData();
  const isProvider = user.role === "provider";
  if (isMongoConnected()) {
    const filter = isProvider
      ? { $or: [{ providerId: user.id }, { customerId: user.id }] }
      : { customerId: user.id };
    if (sinceIso) {
      const sinceDate = new Date(sinceIso);
      if (!Number.isNaN(sinceDate.getTime())) {
        filter.updatedAt = { $gt: sinceDate };
      }
    }
    const docs = await BookingModel.find(filter).sort({ updatedAt: -1 }).limit(50);
    return docs.map(serializeDoc);
  }

  return memoryStore.bookings
    .filter((b) => {
      const owned = isProvider
        ? b.providerId === user.id || b.customerId === user.id
        : b.customerId === user.id;
      if (!owned) return false;
      if (sinceIso) {
        return new Date(b.updatedAt).getTime() > new Date(sinceIso).getTime();
      }
      return true;
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function findBookingById(id) {
  await ensureSeedData();
  const safeId = String(id || "");
  if (isMongoConnected()) {
    const doc = await BookingModel.findById(safeId).catch(() => null);
    return serializeDoc(doc);
  }
  return memoryStore.bookings.find((b) => b.id === safeId) || null;
}

export async function updateBookingStatusRecord(id, status) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const doc = await BookingModel.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    );
    return serializeDoc(doc);
  }
  const item = memoryStore.bookings.find((b) => b.id === id);
  if (!item) return null;
  item.status = status;
  item.updatedAt = new Date().toISOString();
  return { ...item };
}

export async function createBillPaymentRecord(payload) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const doc = await BillPaymentModel.create(payload);
    return serializeDoc(doc);
  }
  const now = new Date().toISOString();
  const bill = {
    id: `bil-${crypto.randomUUID().slice(0, 8)}`,
    ...payload,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.bills.unshift(bill);
  return { ...bill };
}

export async function queryUserBillPayments(userId) {
  await ensureSeedData();
  if (isMongoConnected()) {
    const docs = await BillPaymentModel.find({ userId }).sort({ createdAt: -1 }).limit(30);
    return docs.map(serializeDoc);
  }
  return memoryStore.bills
    .filter((b) => b.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
