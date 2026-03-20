const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');

const uploadsDir = env.uploadDir;
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXT.has(extension)
      ? extension
      : file.mimetype === 'image/jpeg'
        ? '.jpg'
        : file.mimetype === 'image/png'
          ? '.png'
          : file.mimetype === 'image/webp'
            ? '.webp'
            : '.gif';

    cb(null, `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${safeExt}`);
  },
});

function fileFilter(req, file, cb) {
  const extension = path.extname(file.originalname || '').toLowerCase();
  const isMimeAllowed = ALLOWED_MIME.has(file.mimetype);
  const isExtAllowed = ALLOWED_EXT.has(extension);

  if (!isMimeAllowed || !isExtAllowed) {
    const err = new Error('Povoleny jsou pouze obrazky JPG, PNG, WEBP nebo GIF.');
    err.status = 400;
    return cb(err);
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.uploadMaxFileSizeMb * 1024 * 1024,
    files: 1,
  },
});

module.exports = {
  upload,
  uploadsDir,
};
