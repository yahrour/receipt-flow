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

export type ReceiptType = z.infer<typeof receiptSchema>;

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

export const monthlyQuerySchema = z.object({
  month: z.coerce
    .number()
    .int()
    .min(1, "Month must be between 1 and 12")
    .max(12, "Month must be between 1 and 12")
    .default(() => new Date().getMonth() + 1),
  year: z.coerce
    .number()
    .int()
    .min(2000, "Year must be 2000 or later")
    .default(() => new Date().getFullYear()),
});

export const yearlyQuerySchema = z.object({
  year: z.coerce
    .number()
    .int()
    .min(2000, "Year must be 2000 or later")
    .default(() => new Date().getFullYear()),
});
