import express from "express";
import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { promisify } from "util";
import { upload } from "../lib/index.js";
import {
  analyzeReceiptController,
  deleteReceiptController,
  getReceiptsController,
  saveReceiptController,
  updateReceiptController,
} from "../controllers/receipts.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { fail, toHttpError } from "../utils/index.js";

export const receiptsRouter = express.Router();

const uploadReceipt = promisify(upload.single("receipt"));

const uploadMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await uploadReceipt(req, res);
    next();
  } catch (e) {
    next(toHttpError(500, e, "Failed to process receipt"));
  }
};

const analyzeLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => fail(res, "Too many requests", 429),
});

receiptsRouter.post(
  "/analyze",
  authMiddleware,
  analyzeLimiter,
  uploadMiddleware,
  analyzeReceiptController,
);
receiptsRouter.get("/", authMiddleware, getReceiptsController);
receiptsRouter.post("/", authMiddleware, saveReceiptController);
receiptsRouter.patch("/:id", authMiddleware, updateReceiptController);
receiptsRouter.delete("/:id", authMiddleware, deleteReceiptController);
