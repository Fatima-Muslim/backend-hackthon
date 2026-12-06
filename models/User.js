import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["customer", "provider"], default: "customer" },
    city: {
      type: String,
      enum: ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"],
      default: "Lahore",
    },
    preferredLang: { type: String, enum: ["en", "ur"], default: "en" },
    verifiedProvider: { type: Boolean, default: false },
    cnicVerified: { type: Boolean, default: false },
    documentUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model("User", userSchema);
