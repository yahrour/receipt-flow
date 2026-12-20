import z from "zod";

export const receiptSchema = z.object({
  merchant: z.string().trim(),
  amount: z.number().positive(),
  date: z.string().trim(),
  category: z.enum([
    "GROCERY",
    "RESTAURANT",
    "TRANSPORT",
    "ENTERTAINMENT",
    "HEALTH",
    "SHOPPING",
    "UTILITY",
    "TRAVEL",
    "OTHER",
  ]),
  currency: z.string().trim(),
});

export const updateReceiptSchema = receiptSchema.partial();

export const updateEmailSchema = z.object({
  newEmail: z.email(),
  currentPassword: z
    .string()
    .min(1, "Please set a password")
    .min(8, "password too short"),
});

export const userPreferencesSchema = z.object({
  currency: z.string().min(1, "No currency provided"),
});
