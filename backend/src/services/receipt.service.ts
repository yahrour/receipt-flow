import { receiptSchema, updateReceiptSchema } from "../schema/index.js";
import createError from "http-errors";
import type { ReceiptType } from "../schema/index.js";
import { isValidId, toHttpError } from "../utils/index.js";
import sharp from "sharp";
import fs from "fs/promises";
import { appConfig } from "../config/config.js";
import { prisma } from "../lib/prisma.js";
import { Category } from "../generated/prisma/enums.js";
import { Prisma } from "../generated/prisma/client.js";
import { ScanReceiptPort } from "../providers/index.js";
import type { ScanReceipt } from "../providers/interface.js";
import z from "zod";

const receiptSelect = {
  id: true,
  merchant: true,
  amount: true,
  receiptDate: true,
  category: true,
  currency: true,
} satisfies Prisma.ReceiptSelect;

type ReceiptRow = Prisma.ReceiptGetPayload<{ select: typeof receiptSelect }>;
const responseSchema = z.toJSONSchema(receiptSchema);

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
  extract: ScanReceipt = ScanReceiptPort,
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

  let result;
  try {
    result = await extract({
      imageBuffer: { ...dataPart },
      prompt,
      jsonSchema: responseSchema,
    });
  } catch (e) {
    if (e instanceof Error) {
      throw createError(502, e.message);
    }
    throw createError(500, "Something went wrong");
  }

  const validated = receiptSchema.safeParse(result);
  if (!validated.success) {
    throw createError(502, "AI returned invalid receipt data");
  }

  return validated.data;
}

export async function saveReceiptService(body: ReceiptType, userId: string) {
  try {
    const receiptData = receiptSchema.parse(body);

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
  } catch (e) {
    throw toHttpError(500, e, "Failed to save receipt");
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
      take: appConfig.paginationLimit + 1,
    });

    const hasNextPage = receipts.length === appConfig.paginationLimit + 1;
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
  } catch (e) {
    throw toHttpError(500, e, "Failed to fetch receipts");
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

  const { data: receiptData, success } = updateReceiptSchema.safeParse(body);
  if (!success) {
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
        throw toHttpError(404, null, "Receipt does not exist");
      }

      const updated = await tx.receipt.findUnique({
        where: { id: receiptId },
        select: receiptSelect,
      });

      return updated ? toReceiptDTO(updated) : null;
    });
  } catch (e) {
    throw toHttpError(500, e, "Failed to update receipt");
  }
}

export async function deleteReceiptService(
  id: string | string[] | undefined,
  userId: string,
) {
  const receiptId = Number(id);
  if (!isValidId(id) || receiptId < 0) {
    throw toHttpError(400, null, "Invalid receipt id");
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
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2025"
    ) {
      throw toHttpError(404, e, "Receipt does not exist");
    }
    throw toHttpError(500, e, "Failed to delete receipt");
  }
}
