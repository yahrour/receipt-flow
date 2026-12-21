import type { NextFunction, Request, Response } from "express";
import { updateEmailSchema } from "../schema/index.js";
import { updateEmailService } from "../services/user.service.js";
import { ok, toHttpError } from "../utils/index.js";

export async function changeEmailController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = updateEmailSchema.parse(req.body);
    await updateEmailService({
      newEmail: data.newEmail,
      currentPassword: data.currentPassword,
      headers: req.headers,
    });
    return ok(res, null, "Email updated successfully");
  } catch (e) {
    return next(toHttpError(500, e, "Failed to update email"));
  }
}
