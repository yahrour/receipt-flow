import { jest, describe, beforeEach, it, expect } from "@jest/globals";
import { Prisma } from "../../src/generated/prisma/client.js";

const mockAggregate = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockGroupBy = jest.fn<(...args: unknown[]) => Promise<unknown[]>>();
const mockQueryRaw = jest.fn<(...args: unknown[]) => Promise<unknown[]>>();

jest.unstable_mockModule("../../src/lib/prisma.ts", () => ({
  prisma: {
    receipt: { aggregate: mockAggregate, groupBy: mockGroupBy },
    $queryRaw: mockQueryRaw,
  },
}));

const { getMonthlySummary, getYearlySpending, getCategoriesSpending } =
  await import("../../src/services/analytics.service");

const USER_ID = "user-1";
const YEAR = 2026;
const MONTH = 6;

describe("analytics service", () => {
  beforeEach(() => {
    mockAggregate.mockReset();
    mockGroupBy.mockReset();
    mockQueryRaw.mockReset();
  });

  describe("getMonthlySummary", () => {
    it("returns numeric totals when receipts exist", async () => {
      mockAggregate.mockResolvedValueOnce({
        _sum: { amount: new Prisma.Decimal("150.50") },
        _avg: { amount: new Prisma.Decimal("50.17") },
        _count: 3,
      });

      const result = await getMonthlySummary(USER_ID, MONTH, YEAR);

      expect(result).toEqual({
        total_amount: 150.5,
        total_receipts: 3,
        average: 50.17,
      });
      expect(mockAggregate).toHaveBeenCalledWith(
        expect.objectContaining({
          _sum: { amount: true },
          _avg: { amount: true },
          _count: true,
        }),
      );
    });

    it("returns zeroed values when there are no receipts", async () => {
      mockAggregate.mockResolvedValueOnce({
        _sum: { amount: null },
        _avg: { amount: null },
        _count: 0,
      });

      const result = await getMonthlySummary(USER_ID, 1, YEAR);

      expect(result).toEqual({
        total_amount: 0,
        total_receipts: 0,
        average: 0,
      });
    });

    it("propagates errors from the aggregate call", async () => {
      mockAggregate.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(getMonthlySummary(USER_ID, MONTH, YEAR)).rejects.toThrow(
        "db connection failed",
      );
    });
  });

  describe("getYearlySpending", () => {
    it("returns monthly totals as numbers", async () => {
      mockQueryRaw.mockResolvedValueOnce([
        { month: 1, total: new Prisma.Decimal("200.00") },
        { month: 3, total: new Prisma.Decimal("75.00") },
      ]);

      const result = await getYearlySpending(USER_ID, YEAR);

      expect(result).toEqual([
        { month: 1, total: 200 },
        { month: 3, total: 75 },
      ]);
    });

    it("returns an empty array when there is no spending", async () => {
      mockQueryRaw.mockResolvedValueOnce([]);

      await expect(getYearlySpending(USER_ID, YEAR)).resolves.toEqual([]);
    });
  });

  describe("getCategoriesSpending", () => {
    it("returns category totals as numbers", async () => {
      mockGroupBy.mockResolvedValueOnce([
        { category: "GROCERY", _sum: { amount: new Prisma.Decimal("300.00") } },
        {
          category: "TRANSPORT",
          _sum: { amount: new Prisma.Decimal("120.00") },
        },
      ]);

      const result = await getCategoriesSpending(USER_ID, MONTH, YEAR);

      expect(result).toEqual([
        { category: "GROCERY", total: 300 },
        { category: "TRANSPORT", total: 120 },
      ]);
    });

    it("defaults a missing sum to zero", async () => {
      mockGroupBy.mockResolvedValueOnce([
        { category: "OTHER", _sum: { amount: null } },
      ]);

      const result = await getCategoriesSpending(USER_ID, MONTH, YEAR);

      expect(result).toEqual([{ category: "OTHER", total: 0 }]);
    });

    it("returns an empty array when there is no data for the period", async () => {
      mockGroupBy.mockResolvedValueOnce([]);

      await expect(
        getCategoriesSpending(USER_ID, MONTH, YEAR),
      ).resolves.toEqual([]);
    });
  });
});
