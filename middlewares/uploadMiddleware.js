import dotenv from "dotenv";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { hasCloudinaryConfig } from "../config/env.js";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const storage = hasCloudinaryConfig()
  ? new CloudinaryStorage({
      cloudinary,
      params: async (req, file) => {
        const folderScope =
          req.body?.scope === "provider" ? "sahulat/providers" : "sahulat/articles";
        return {
          folder: folderScope,
          allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"],
          resource_type: file.mimetype === "application/pdf" ? "raw" : "image",
        };
      },
    })
  : multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
  },
  fileFilter: (_req, file, cb) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      cb(new Error("Only JPG, PNG, WEBP, and PDF files are allowed"));
      return;
    }
    cb(null, true);
  },
});

export default upload;
