import type { NextFunction, Request, Response } from "express";
import { ok } from "../utils/index.js";
import {
  getPreferences,
  updatePreferences,
} from "../services/preferences.service.js";

export async function updatePreferencesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    await updatePreferences(req.user.id, req.body);
    return ok(res, null, "Preferences updated successfully");
  } catch (e) {
    return next(e);
  }
}

export async function getPreferencesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await getPreferences(req.user.id);
    return ok(res, data, "Preferences fetched successfully");
  } catch (e) {
    return next(e);
  }
}
