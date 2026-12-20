import { receiptSchema, updateReceiptSchema } from "../schema/index.js";
import createError from "http-errors";
import type { ReceiptType } from "../controllers/receipts.controller.js";
import { isValidId } from "../utils/index.js";
import { GoogleGenAI } from "@google/genai";
import z from "zod";
import { env } from "../config/env.js";
import sharp from "sharp";
import fs from "fs/promises";
import { config } from "../config/config.js";
import { prisma } from "../lib/prisma.js";
import { Category } from "../generated/prisma/enums.js";
import { Prisma } from "../generated/prisma/client.js";

const receiptSelect = {
  id: true,
  merchant: true,
  amount: true,
  receiptDate: true,
  category: true,
  currency: true,
} satisfies Prisma.ReceiptSelect;

type ReceiptRow = Prisma.ReceiptGetPayload<{ select: typeof receiptSelect }>;

function toReceiptDTO(row: ReceiptRow) {
  return {
    id: row.id,
    merchant: row.merchant,
    amount: row.amount.toNumber(),
    receipt_date: row.receiptDate,
    category: row.category,
    currency: row.currency,
  };
}

const AI_TIMEOUT_MS = 30_000;
const AI_MAX_ATTEMPTS = 3;

const genAI = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

async function generateWithRetry(
  params: Parameters<typeof genAI.models.generateContent>[0],
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await genAI.models.generateContent(params);
    } catch (err) {
      if (attempt >= AI_MAX_ATTEMPTS) throw err;
      await new Promise((resolve) =>
        setTimeout(resolve, 2 ** (attempt - 1) * 500),
      );
    }
  }
}

const prompt = `
You are a specialized OCR agent for financial documents.
Extract the receipt data accurately and return the following fields:
- merchant: the store or business name
- amount: the total amount paid as a number (e.g. 12.99). If not found, return null.
- date: Use ISO 8601 format (YYYY-MM-DD). If the year is missing on the receipt assume 2026.
- category: one of: GROCERY, RESTAURANT, TRANSPORT, ENTERTAINMENT, HEALTH, SHOPPING, UTILITY, TRAVEL, OTHER.

If a field cannot be determined with confidence, return null. Do NOT guess.`;

export async function analyzeReceiptService(
  filePath: string | undefined,
  mimeType: string | undefined,
) {
  let dataPart;

  if (!filePath || !mimeType) throw createError(400, "No Receipt provided");

  const fileBuffer = await fs.readFile(filePath);

  if (mimeType.startsWith("image/")) {
    const optimizedBuffer = await sharp(fileBuffer)
      .resize({ width: 1200, withoutEnlargement: true })
      .rotate()
      .grayscale()
      .jpeg({ quality: 85 })
      .toBuffer();
    dataPart = {
      data: optimizedBuffer.toString("base64"),
      mimeType: "image/jpeg",
    };
  } else {
    throw createError(415, "Unsupported file type");
  }

  const result = await generateWithRetry({
    model: "gemini-3.5-flash",
    config: {
      responseJsonSchema: z.toJSONSchema(receiptSchema),
      responseMimeType: "application/json",
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
    },
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: { data: dataPart.data, mimeType: dataPart.mimeType },
          },
        ],
      },
    ],
  });

  const rawText = result.text;
  if (!rawText) {
    throw createError(502, "Empty response from AI");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw createError(502, "AI returned malformed data");
  }

  const validated = receiptSchema.safeParse(parsed);
  if (!validated.success) {
    throw createError(422, "AI returned invalid receipt data");
  }

  return validated.data;
}

export async function saveReceiptService(body: ReceiptType, userId: string) {
  // Validation
  let receiptData;
  try {
    receiptData = receiptSchema.parse(body);
  } catch {
    throw createError(400, "Invalid receipt");
  }

  // Saving
  try {
    const created = await prisma.receipt.create({
      data: {
        merchant: receiptData.merchant,
        amount: receiptData.amount,
        receiptDate: new Date(receiptData.date),
        currency: receiptData.currency,
        category: receiptData.category,
        userId,
      },
      select: receiptSelect,
    });

    return toReceiptDTO(created);
  } catch {
    throw createError(500, "Failed to save receipt");
  }
}

function isCategory(value: string): value is Category {
  return (Object.values(Category) as string[]).includes(value);
}

export async function getReceiptsService(
  userId: string,
  nextCursor: string | undefined,
  search: string | null,
  category: string | null,
  date: Date,
) {
  try {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const startOfMonth = new Date(Date.UTC(year, month, 1));
    const startOfNextMonth = new Date(Date.UTC(year, month + 1, 1));

    const where: Prisma.ReceiptWhereInput = {
      userId,
      receiptDate: { gte: startOfMonth, lt: startOfNextMonth },
    };

    if (search) {
      where.merchant = { contains: search, mode: "insensitive" };
    }

    if (category) {
      const normalized = category.toUpperCase();
      if (isCategory(normalized)) where.category = normalized;
    }

    if (nextCursor) {
      const decodedId = Number(
        Buffer.from(nextCursor, "base64").toString("utf-8"),
      );
      if (Number.isInteger(decodedId)) {
        where.id = { lt: decodedId };
      }
    }

    const receipts = await prisma.receipt.findMany({
      where,
      select: receiptSelect,
      orderBy: { id: "desc" },
      take: config.paginationLimit + 1,
    });

    const hasNextPage = receipts.length === config.paginationLimit + 1;
    if (hasNextPage) receipts.pop();

    const lastItem = receipts[receipts.length - 1];
    const newNextCursor =
      hasNextPage && lastItem
        ? Buffer.from(String(lastItem.id), "utf-8").toString("base64")
        : null;

    return {
      receipts: receipts.map(toReceiptDTO),
      nextCursor: newNextCursor,
      hasNextPage,
    };
  } catch {
    throw createError(500, "Failed to fetch receipts");
  }
}

export async function updateReceiptService(
  id: string | string[] | undefined,
  body: Partial<ReceiptType>,
  userId: string,
) {
  const receiptId = Number(id);
  if (!isValidId(id) || receiptId < 0) {
    throw createError(400, "Invalid receipt id");
  }

  let receiptData;
  try {
    receiptData = updateReceiptSchema.parse(body);
  } catch {
    throw createError(400, "Invalid receipt");
  }

  if (Object.keys(receiptData).length === 0) {
    throw createError(400, "No fields provided");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const data: Prisma.ReceiptUpdateManyMutationInput = {};
      if (receiptData.merchant !== undefined)
        data.merchant = receiptData.merchant;
      if (receiptData.amount !== undefined) data.amount = receiptData.amount;
      if (receiptData.category !== undefined)
        data.category = receiptData.category;
      if (receiptData.currency !== undefined)
        data.currency = receiptData.currency;
      if (receiptData.date !== undefined)
        data.receiptDate = new Date(receiptData.date);

      const { count } = await tx.receipt.updateMany({
        where: { id: receiptId, userId },
        data,
      });

      if (count === 0) {
        throw createError(404, "Receipt not found or unauthorized");
      }

      const updated = await tx.receipt.findUnique({
        where: { id: receiptId },
        select: receiptSelect,
      });

      return updated ? toReceiptDTO(updated) : null;
    });
  } catch (e) {
    if (createError.isHttpError(e)) throw e;
    throw createError(500, "Failed to update receipt");
  }
}

export async function deleteReceiptService(
  id: string | string[] | undefined,
  userId: string,
) {
  const receiptId = Number(id);
  if (!isValidId(id) || receiptId < 0) {
    throw createError(400, "Invalid receipt id");
  }

  try {
    const result = await prisma.receipt.delete({
      where: {
        id: receiptId,
        userId,
      },
      omit: { userId: true },
    });

    return result;
  } catch (e) {
    if (createError.isHttpError(e)) throw e;
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2025"
    ) {
      throw createError(404, "Receipt not found or unauthorized");
    }
    throw createError(500, "Failed to delete receipt");
  }
}
