import { Router } from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif"
]);
const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "avif", "gif"];
const ALLOWED_FOLDERS = new Set(["littroi_media", "littroi_blog", "littroi_case_studies"]);

const sanitizeFolder = (folder) => (ALLOWED_FOLDERS.has(folder) ? folder : "littroi_media");

// Configure multer for in-memory buffer storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP, AVIF, and GIF image files are allowed"), false);
    }
  }
});

// Helper function: upload buffer to Cloudinary
const uploadToCloudinary = (buffer, folder = "littroi_media") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: sanitizeFolder(folder),
        resource_type: "image",
        allowed_formats: ALLOWED_FORMATS,
        quality: "auto",
        fetch_format: "auto"
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    uploadStream.end(buffer);
  });
};

// ==================== POST /api/upload/single ====================
router.post("/single", authenticate, authorize("admin"), upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image file provided" });
    }

    const result = await uploadToCloudinary(req.file.buffer);
    res.json({
      success: true,
      url: result.secure_url,
      public_id: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format
    });
  } catch (error) {
    console.error("Cloudinary single upload error:", error);
    next(error);
  }
});

// ==================== POST /api/upload/multiple ====================
router.post("/multiple", authenticate, authorize("admin"), upload.array("images", 12), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No image files provided" });
    }

    const uploadPromises = req.files.map((file) => uploadToCloudinary(file.buffer));
    const results = await Promise.all(uploadPromises);

    const urls = results.map((r) => r.secure_url);
    res.json({
      success: true,
      count: urls.length,
      urls,
      data: results
    });
  } catch (error) {
    console.error("Cloudinary multiple upload error:", error);
    next(error);
  }
});

// ==================== POST /api/upload/base64 ====================
router.post("/base64", authenticate, authorize("admin"), async (req, res, next) => {
  try {
    const { image, folder = "littroi_media" } = req.body;
    if (!image || typeof image !== "string" || !/^data:image\/(jpeg|jpg|png|webp|avif|gif);base64,/i.test(image)) {
      return res.status(400).json({ success: false, message: "Valid base64 image data URI is required" });
    }

    const result = await cloudinary.uploader.upload(image, {
      folder: sanitizeFolder(folder),
      resource_type: "image",
      allowed_formats: ALLOWED_FORMATS,
      quality: "auto",
      fetch_format: "auto"
    });

    res.json({
      success: true,
      url: result.secure_url,
      public_id: result.public_id
    });
  } catch (error) {
    console.error("Cloudinary base64 upload error:", error);
    next(error);
  }
});

// ==================== DELETE /api/upload / POST /api/upload/delete ====================
const handleDeleteImage = async (req, res, next) => {
  try {
    const { url, public_id, urls, public_ids } = req.body;
    const targetItems = urls || public_ids || url || public_id;

    if (!targetItems) {
      return res.status(400).json({
        success: false,
        message: "Please provide url, public_id, urls, or public_ids to delete"
      });
    }

    const { deleteFromCloudinary } = await import("../config/cloudinary.js");
    const results = await deleteFromCloudinary(targetItems);

    res.json({
      success: true,
      message: "Cloudinary image(s) deleted successfully",
      results
    });
  } catch (error) {
    console.error("Cloudinary delete error:", error);
    next(error);
  }
};

router.post("/delete", authenticate, authorize("admin"), handleDeleteImage);
router.delete("/", authenticate, authorize("admin"), handleDeleteImage);

export default router;

