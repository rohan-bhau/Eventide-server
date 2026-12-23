import { Router } from "express";
import multer from "multer";
import { authenticate, verifyOrganizer } from "../../middleware/auth.middleware";
import { AppError } from "../../utils/appError";
import { uploadImageController } from "./upload.controller";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(new AppError(400, "Only JPEG, PNG, and WebP images are allowed"));
      return;
    }
    callback(null, true);
  },
});

const uploadRouter = Router();

uploadRouter.post(
  "/image",
  authenticate,
  verifyOrganizer,
  imageUpload.single("image"),
  uploadImageController
);

export { uploadRouter };
