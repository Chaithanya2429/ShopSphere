import multer from 'multer';
import { Request } from 'express';
import { AppError } from '../utils/AppError.js';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
const MAX_FILES_COUNT = 5;

const storage = multer.memoryStorage();

const imageFileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (!file.mimetype.startsWith('image/')) {
    return cb(new AppError('Only image files are allowed.', 400));
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_COUNT,
  },
  fileFilter: imageFileFilter,
});
