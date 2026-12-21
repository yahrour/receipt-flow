import type { Request } from "express";
import multer from "multer";
import createError from "http-errors";
import fs from "fs";
import { appConfig } from "../config/config.js";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(appConfig.uploadDir, { recursive: true });
    cb(null, appConfig.uploadDir);
  },
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  if (appConfig.allowedFileTypes.includes(file.mimetype)) {
    return cb(null, true);
  }
  cb(createError(400, "Invalid file type. Only images are allowed."));
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { files: 1, fileSize: appConfig.maxFileSize },
});
