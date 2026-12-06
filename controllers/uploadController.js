import { hasCloudinaryConfig } from "../config/env.js";
import { updateUserDocument } from "../utils/dataStore.js";

export async function handleMediaUpload(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const isCloudinary = hasCloudinaryConfig() && Boolean(req.file.path);
    const url = isCloudinary
      ? req.file.path
      : `memory://uploaded/${encodeURIComponent(req.file.originalname)}`;

    if (req.body?.scope === "provider" && req.user?.id) {
      await updateUserDocument(req.user.id, url);
    }

    return res.status(201).json({
      url,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storage: isCloudinary ? "cloudinary" : "preview_memory",
    });
  } catch (err) {
    console.error("[Sahulat Upload] Upload error:", err.message);
    return res.status(500).json({ error: "File upload failed" });
  }
}
