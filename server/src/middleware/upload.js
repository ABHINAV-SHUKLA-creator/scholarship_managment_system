/**
 * Upload Middleware
 * Configures Multer for file uploads
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

export const UPLOAD_ROOT = path.resolve(process.cwd(), env.UPLOAD_DIR);
fs.mkdirSync(UPLOAD_ROOT, { recursive: true }); // the folder must exist or the first upload fails

const EXT = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };

const storage = multer.diskStorage({
  destination: UPLOAD_ROOT,

  filename: function (req, file, cb) {
    cb(null, crypto.randomUUID() + EXT[file.mimetype]);
  }
});

const fileFilter = (req, file, cb) => {
  if (EXT[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new ApiError(400, 'Only PDF, JPG, and PNG files are allowed!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    files: 1,

    // Multipart form limits
    fields: 5,
    fieldSize: 16 * 1024,
    fieldNameSize: 100,
    parts: 6,
  },
  fileFilter: fileFilter
});

// full path of a stored file (path.basename blocks "../" tricks)
const uploadedFilePath = (storedName) => path.join(UPLOAD_ROOT, path.basename(storedName));


export { upload , uploadedFilePath};
