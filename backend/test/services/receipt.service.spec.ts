import { jest, describe, beforeEach, it, expect } from "@jest/globals";
import { Prisma } from "../../src/generated/prisma/client.js";
import type { ScanReceipt } from "../../src/providers/interface.js";

const mockCreate = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockFindMany = jest.fn<(...args: unknown[]) => Promise<unknown[]>>();
const mockUpdateMany = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockFindUnique = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockDelete = jest.fn<(...args: unknown[]) => Promise<unknown>>();

interface Tx {
  receipt: {
    updateMany: typeof mockUpdateMany;
    findUnique: typeof mockFindUnique;
  };
}

const mockTransaction = jest.fn<(cb: (tx: Tx) => unknown) => unknown>((cb) =>
  cb({ receipt: { updateMany: mockUpdateMany, findUnique: mockFindUnique } }),
);

const mockReadFile = jest.fn<() => Promise<Buffer>>();
const mockToBuffer = jest.fn<() => Promise<Buffer>>();
const mockGenerateContent =
  jest.fn<(args: unknown) => Promise<{ text?: string | null }>>();
const mockExtract = jest.fn<ScanReceipt>();

jest.unstable_mockModule("../../src/lib/prisma.ts", () => ({
  prisma: {
    receipt: {
      create: mockCreate,
      findMany: mockFindMany,
      updateMany: mockUpdateMany,
      findUnique: mockFindUnique,
      delete: mockDelete,
    },
    $transaction: mockTransaction,
  },
}));

jest.unstable_mockModule("fs/promises", () => ({
  default: { readFile: mockReadFile },
}));

jest.unstable_mockModule("sharp", () => ({
  __esModule: true,
  default: jest.fn(() => ({
    resize: jest.fn().mockReturnThis(),
    rotate: jest.fn().mockReturnThis(),
    grayscale: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    toBuffer: mockToBuffer,
  })),
}));

jest.unstable_mockModule("@google/genai", () => ({
  GoogleGenAI: jest.fn(() => ({
    models: { generateContent: mockGenerateContent },
  })),
}));

const {
  analyzeReceiptService,
  saveReceiptService,
  getReceiptsService,
  updateReceiptService,
  deleteReceiptService,
} = await import("../../src/services/receipt.service");

const USER_ID = "user-1";
const DATE = new Date("2026-06-01");

const validReceipt = {
  merchant: "Starbucks",
  amount: 12.99,
  date: "2026-06-01",
  category: "RESTAURANT" as const,
  currency: "USD",
};

// A row shaped like what Prisma returns for `receiptSelect`.
const makeRow = (over: Record<string, unknown> = {}) => ({
  id: 1,
  merchant: "Starbucks",
  amount: { toNumber: () => 12.99 },
  receiptDate: DATE,
  category: "RESTAURANT",
  currency: "USD",
  ...over,
});

// The shape a row is mapped to before it leaves the API.
const makeDTO = (over: Record<string, unknown> = {}) => ({
  id: 1,
  merchant: "Starbucks",
  amount: 12.99,
  receipt_date: DATE,
  category: "RESTAURANT",
  currency: "USD",
  ...over,
});

describe("receipt service", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockFindMany.mockReset();
    mockUpdateMany.mockReset();
    mockFindUnique.mockReset();
    mockDelete.mockReset();
    mockReadFile.mockReset();
    mockToBuffer.mockReset();
    mockGenerateContent.mockReset();
    mockExtract.mockReset();
  });

  describe("analyzeReceiptService", () => {
    it("returns parsed receipt data", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify(validReceipt),
      });

      const result = await analyzeReceiptService(
        "/tmp/receipt.jpg",
        "image/jpeg",
      );

      expect(result).toEqual(validReceipt);
      expect(mockGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({ model: "gemini-3.5-flash" }),
      );
    });

    it("throws a 400 error when no file is provided", async () => {
      await expect(
        analyzeReceiptService(undefined, undefined),
      ).rejects.toMatchObject({ status: 400 });
    });

    it("throws a 415 error for unsupported file types", async () => {
      await expect(
        analyzeReceiptService("/tmp/receipt.pdf", "application/pdf"),
      ).rejects.toMatchObject({ status: 415 });
    });

    it("throws a 502 error when the model returns no text", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockGenerateContent.mockResolvedValue({ text: "" });

      await expect(
        analyzeReceiptService("/tmp/receipt.jpg", "image/jpeg"),
      ).rejects.toMatchObject({ status: 502 });
    });

    it("throws a 502 error when the model returns malformed JSON", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockGenerateContent.mockResolvedValue({ text: "not-json" });

      await expect(
        analyzeReceiptService("/tmp/receipt.jpg", "image/jpeg"),
      ).rejects.toMatchObject({ status: 502 });
    });

    it("throws a 502 error when the model returns invalid receipt data", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({ merchant: "Starbucks" }),
      });

      await expect(
        analyzeReceiptService("/tmp/receipt.jpg", "image/jpeg"),
      ).rejects.toMatchObject({ status: 502 });
    });

    it("retries the model call after a transient failure", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockGenerateContent
        .mockRejectedValueOnce(new Error("transient failure"))
        .mockResolvedValueOnce({ text: JSON.stringify(validReceipt) });

      const result = await analyzeReceiptService(
        "/tmp/receipt.jpg",
        "image/jpeg",
      );

      expect(result).toEqual(validReceipt);
      expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    });
  });

  describe("analyzeReceiptService (injected extractor)", () => {
    it("uses the injected extractor and returns validated data", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockExtract.mockResolvedValue(validReceipt);

      const result = await analyzeReceiptService(
        "/tmp/receipt.jpg",
        "image/jpeg",
        mockExtract,
      );

      expect(result).toEqual(validReceipt);
      expect(mockExtract).toHaveBeenCalledTimes(1);
      expect(mockGenerateContent).not.toHaveBeenCalled();
    });

    it("rejects invalid extractor output with a 502", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockExtract.mockResolvedValue({ merchant: "Starbucks" });

      await expect(
        analyzeReceiptService("/tmp/receipt.jpg", "image/jpeg", mockExtract),
      ).rejects.toMatchObject({ status: 502 });
    });

    it("propagates an error thrown by the extractor", async () => {
      mockReadFile.mockResolvedValue(Buffer.from("image-bytes"));
      mockToBuffer.mockResolvedValue(Buffer.from("optimized"));
      mockExtract.mockRejectedValue(new Error("provider down"));

      await expect(
        analyzeReceiptService("/tmp/receipt.jpg", "image/jpeg", mockExtract),
      ).rejects.toThrow("provider down");
    });
  });

  describe("saveReceiptService", () => {
    it("saves a valid receipt and returns the mapped row", async () => {
      mockCreate.mockResolvedValueOnce(makeRow());

      const result = await saveReceiptService(validReceipt, USER_ID);

      expect(result).toEqual(makeDTO());
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            merchant: "Starbucks",
            amount: 12.99,
            receiptDate: DATE,
            category: "RESTAURANT",
            currency: "USD",
            userId: USER_ID,
          }),
          select: expect.any(Object),
        }),
      );
    });

    it("throws a 400 error for an invalid receipt", async () => {
      await expect(
        // @ts-expect-error deliberately missing receipt fields
        saveReceiptService({ merchant: "Starbucks" } as unknown, USER_ID),
      ).rejects.toMatchObject({ status: 400 });
    });

    it("throws a 500 error when the create fails", async () => {
      mockCreate.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(
        saveReceiptService(validReceipt, USER_ID),
      ).rejects.toMatchObject({ status: 500 });
    });
  });

  describe("getReceiptsService", () => {
    const date = new Date(2026, 5, 15); // June 2026

    it("returns receipts with a next cursor when there are more pages", async () => {
      const rows = Array.from({ length: 11 }, (_, i) => makeRow({ id: i + 1 }));
      mockFindMany.mockResolvedValueOnce(rows);

      const result = await getReceiptsService(
        USER_ID,
        undefined,
        null,
        null,
        date,
      );

      expect(result.hasNextPage).toBe(true);
      expect(result.receipts).toHaveLength(10);
      expect(result.nextCursor).toBe(
        Buffer.from("10", "utf-8").toString("base64"),
      );
    });

    it("returns no next cursor when there are no more pages", async () => {
      mockFindMany.mockResolvedValueOnce([
        makeRow({ id: 1 }),
        makeRow({ id: 2 }),
      ]);

      const result = await getReceiptsService(
        USER_ID,
        undefined,
        null,
        null,
        date,
      );

      expect(result.hasNextPage).toBe(false);
      expect(result.receipts).toEqual([makeDTO({ id: 1 }), makeDTO({ id: 2 })]);
      expect(result.nextCursor).toBeNull();
    });

    it("decodes the cursor and filters by id", async () => {
      const cursor = Buffer.from("42", "utf-8").toString("base64");
      mockFindMany.mockResolvedValueOnce([]);

      await getReceiptsService(USER_ID, cursor, null, null, date);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: { lt: 42 } }),
        }),
      );
    });

    it("applies search and category filters", async () => {
      mockFindMany.mockResolvedValueOnce([]);

      await getReceiptsService(
        USER_ID,
        undefined,
        "starbucks",
        "restaurant",
        date,
      );

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            merchant: { contains: "starbucks", mode: "insensitive" },
            category: "RESTAURANT",
          }),
        }),
      );
    });

    it("throws a 500 error when the query fails", async () => {
      mockFindMany.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(
        getReceiptsService(USER_ID, undefined, null, null, date),
      ).rejects.toMatchObject({ status: 500 });
    });
  });

  describe("updateReceiptService", () => {
    it("throws a 400 error for an invalid id", async () => {
      await expect(
        updateReceiptService("abc", validReceipt, USER_ID),
      ).rejects.toMatchObject({ status: 400 });
    });

    it("throws a 400 error for an invalid receipt body", async () => {
      await expect(
        updateReceiptService(
          "1",
          // @ts-expect-error invalid category value
          { category: "NOPE" },
          USER_ID,
        ),
      ).rejects.toMatchObject({ status: 400 });
    });

    it("only updates the provided fields", async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockFindUnique.mockResolvedValueOnce(makeRow({ merchant: "New Name" }));

      const result = await updateReceiptService(
        "1",
        { merchant: "New Name" },
        USER_ID,
      );

      expect(result).toEqual(makeDTO({ merchant: "New Name" }));
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: { id: 1, userId: USER_ID },
        data: { merchant: "New Name" },
      });
    });

    it("updates the receipt and returns the mapped row", async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockFindUnique.mockResolvedValueOnce(makeRow());

      const result = await updateReceiptService("1", validReceipt, USER_ID);

      expect(result).toEqual(makeDTO());
      expect(mockUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1, userId: USER_ID },
          data: expect.objectContaining({
            category: "RESTAURANT",
            receiptDate: DATE,
          }),
        }),
      );
    });

    it("throws a 404 error when the receipt is not found", async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 0 });

      await expect(
        updateReceiptService("1", validReceipt, USER_ID),
      ).rejects.toMatchObject({ status: 404 });
    });

    it("throws a 500 error when the transaction fails", async () => {
      mockUpdateMany.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(
        updateReceiptService("1", validReceipt, USER_ID),
      ).rejects.toMatchObject({ status: 500 });
    });
  });

  describe("deleteReceiptService", () => {
    it("throws a 400 error for an invalid id", async () => {
      await expect(deleteReceiptService("abc", USER_ID)).rejects.toMatchObject({
        status: 400,
      });
    });

    it("deletes the receipt scoped to the user", async () => {
      const deleted = makeRow();
      mockDelete.mockResolvedValueOnce(deleted);

      const result = await deleteReceiptService("1", USER_ID);

      expect(result).toEqual(deleted);
      expect(mockDelete).toHaveBeenCalledWith({
        where: { id: 1, userId: USER_ID },
        omit: { userId: true },
      });
    });

    it("throws a 404 error when the receipt is not found", async () => {
      mockDelete.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError("not found", {
          code: "P2025",
          clientVersion: "test",
        }),
      );

      await expect(deleteReceiptService("1", USER_ID)).rejects.toMatchObject({
        status: 404,
      });
    });

    it("throws a 500 error when the delete fails", async () => {
      mockDelete.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(deleteReceiptService("1", USER_ID)).rejects.toMatchObject({
        status: 500,
      });
    });
  });
});
