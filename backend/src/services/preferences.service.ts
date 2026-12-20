import z from "zod";
import { userPreferencesSchema } from "../schema/index.js";
import createError from "http-errors";
import { prisma } from "../lib/prisma.js";

type UserPreferencesSchema = z.infer<typeof userPreferencesSchema>;
export async function UpdatePreferencesService(
  userId: string,
  body: UserPreferencesSchema,
) {
  try {
    const data = userPreferencesSchema.parse(body);

    await prisma.userPreferences.upsert({
      where: { userId },
      update: data,
      create: { ...data, userId },
    });

    return null;
  } catch (e) {
    if (createError.isHttpError(e)) throw e;
    if (e instanceof z.ZodError) {
      throw createError(422, "Failed to update");
    }
    throw createError(500, "Failed to update");
  }
}

export async function GetPreferencesService(userId: string) {
  try {
    return await prisma.userPreferences.findUnique({
      where: { userId },
      omit: { userId: true },
    });
  } catch (e) {
    if (createError.isHttpError(e)) throw e;
    throw createError(500, "Failed to fetch");
  }
}
