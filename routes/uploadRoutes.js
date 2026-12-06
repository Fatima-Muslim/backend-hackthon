import { Router } from "express";
import { handleMediaUpload } from "../controllers/uploadController.js";
import { requireAuth } from "../middlewares/authMiddleware.js";
import upload from "../middlewares/uploadMiddleware.js";

const router = Router();

router.post("/", requireAuth, (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "Invalid file upload" });
    }
    return next();
  });
}, handleMediaUpload);

export default router;
