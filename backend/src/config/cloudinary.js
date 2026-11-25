const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;

/**
 * Cloudinary is the single home for uploaded images (Render's disk is wiped on every deploy,
 * so nothing may be stored under /uploads in production).
 * Required env: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ROOT_FOLDER = process.env.CLOUDINARY_FOLDER || 'addhomes';
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const imageOnly = (req, file, cb) => {
  if (ALLOWED_MIME.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only image files (jpeg, png, webp, gif) are allowed'), false);
};

/**
 * Multer middleware that streams uploads straight to Cloudinary.
 * After it runs, each file's `path` is the Cloudinary https URL — store that in the database.
 */
function createImageUpload({ folder, prefix = 'img', maxFiles = 10, maxSizeMb = 5 } = {}) {
  const storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `${ROOT_FOLDER}/${folder}`,
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
      public_id: () => `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}`,
    },
  });
  return multer({
    storage,
    fileFilter: imageOnly,
    limits: { fileSize: maxSizeMb * 1024 * 1024, files: maxFiles },
  });
}

const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

module.exports = { cloudinary, createImageUpload, isCloudinaryConfigured, ROOT_FOLDER };
