const { createImageUpload } = require('./cloudinary');

// News post photos → Cloudinary (file.path is the image URL).
module.exports = createImageUpload({ folder: 'news', prefix: 'news' });
