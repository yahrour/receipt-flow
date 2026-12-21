import z from "zod";
import { userPreferencesSchema } from "../schema/index.js";
import { prisma } from "../lib/prisma.js";
import { toHttpError } from "../utils/index.js";

type UserPreferencesSchema = z.infer<typeof userPreferencesSchema>;

export async function updatePreferences(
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
    throw toHttpError(500, e, "Failed to update preferences");
  }
}

export async function getPreferences(userId: string) {
  try {
    return await prisma.userPreferences.findUnique({
      where: { userId },
      omit: { userId: true },
    });
  } catch (e) {
    throw toHttpError(500, e, "Failed to fetch preferences");
  }
}
