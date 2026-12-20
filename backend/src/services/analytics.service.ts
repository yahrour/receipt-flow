import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

export async function getMonthlySummary(
  userId: string,
  month: number,
  year: number,
) {
  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 1));

  const result = await prisma.receipt.aggregate({
    where: {
      userId,
      receiptDate: { gte: startDate, lt: endDate },
    },
    _sum: { amount: true },
    _avg: { amount: true },
    _count: true,
  });

  return {
    total_amount: result._sum.amount?.toNumber() ?? 0,
    total_receipts: result._count,
    average: result._avg.amount?.toDecimalPlaces(2).toNumber() ?? 0,
  };
}

interface MonthlyTotal {
  month: number;
  total: Prisma.Decimal;
}
export async function getYearlySpending(userId: string, year: number) {
  const startDate = new Date(Date.UTC(year, 0, 1));
  const endDate = new Date(Date.UTC(year + 1, 0, 1));

  const rows = await prisma.$queryRaw<MonthlyTotal[]>`
      SELECT EXTRACT(MONTH FROM receipt_date)::int AS month,
             SUM(amount) AS total
      FROM receipts
      WHERE user_id = ${userId}
        AND receipt_date >= ${startDate}
        AND receipt_date < ${endDate}
      GROUP BY month
      ORDER BY month ASC
    `;

  return rows.map((row) => ({ month: row.month, total: Number(row.total) }));
}

export async function getCategoriesSpending(
  userId: string,
  month: number,
  year: number,
) {
  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 1));

  const grouped = await prisma.receipt.groupBy({
    by: ["category"],
    where: {
      userId,
      receiptDate: { gte: startDate, lt: endDate },
    },
    _sum: { amount: true },
    orderBy: { _sum: { amount: "desc" } },
  });

  return grouped.map((row) => ({
    category: row.category,
    total: row._sum.amount?.toNumber() ?? 0,
  }));
}
