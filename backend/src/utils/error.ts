import createError from "http-errors";
import { z } from "zod";

export function toHttpError(
  statusCode: number,
  err: unknown,
  fallback: string,
) {
  if (createError.isHttpError(err)) return err;
  if (err instanceof z.ZodError) return createError(400, "Invalid request");
  return createError(statusCode, fallback, { cause: err });
}
