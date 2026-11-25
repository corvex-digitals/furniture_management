const { createImageUpload } = require('./cloudinary');

// General admin image uploads (products, website content, production photos) → Cloudinary.
module.exports = createImageUpload({ folder: 'uploads', prefix: 'upload' });
