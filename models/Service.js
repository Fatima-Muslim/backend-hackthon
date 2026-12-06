import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    providerId: { type: String, required: true, index: true },
    providerName: { type: String, required: true, trim: true },
    providerNameUr: { type: String, required: true, trim: true },
    titleEn: { type: String, required: true, trim: true, maxlength: 120 },
    titleUr: { type: String, required: true, trim: true, maxlength: 140 },
    descriptionEn: { type: String, required: true, trim: true, maxlength: 600 },
    descriptionUr: { type: String, required: true, trim: true, maxlength: 600 },
    category: {
      type: String,
      enum: ["home", "health", "tutoring"],
      required: true,
      index: true,
    },
    subCategoryEn: { type: String, required: true, trim: true },
    subCategoryUr: { type: String, required: true, trim: true },
    city: {
      type: String,
      enum: ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"],
      required: true,
      index: true,
    },
    pricePkr: { type: Number, required: true, min: 100 },
    unitEn: { type: String, default: "per visit" },
    unitUr: { type: String, default: "فی وزٹ" },
    rating: { type: Number, default: 4.8, min: 1, max: 5 },
    reviewCount: { type: Number, default: 0 },
    responseMins: { type: Number, default: 45 },
    imageUrl: { type: String, default: "" },
    verifiedBadge: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ServiceModel = mongoose.models.Service || mongoose.model("Service", serviceSchema);
