import type { NextFunction, Request, Response } from "express";
import {
  getCategoriesSpending,
  getYearlySpending,
  getMonthlySummary,
} from "../services/analytics.service.js";
import { monthlyQuerySchema, yearlyQuerySchema } from "../schema/index.js";
import { ok } from "../utils/index.js";

export async function monthlySummaryController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { month, year } = monthlyQuerySchema.parse(req.query);
    const result = await getMonthlySummary(req.user.id, month, year);
    return ok(res, result, "Analytics summary fetched successfully");
  } catch (e) {
    return next(e);
  }
}

export async function yearlySpendingController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { year } = yearlyQuerySchema.parse(req.query);
    const result = await getYearlySpending(req.user.id, year);
    return ok(res, result, "Yearly spending fetched successfully");
  } catch (e) {
    return next(e);
  }
}

export async function categoriesSpendingController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { month, year } = monthlyQuerySchema.parse(req.query);
    const result = await getCategoriesSpending(req.user.id, month, year);
    return ok(res, result, "Category spending fetched successfully");
  } catch (e) {
    return next(e);
  }
}
