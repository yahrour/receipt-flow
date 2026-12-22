import type { authClient } from "@/lib/auth";
import type { RECEIPT_CATEGORIES } from "@/constants";

export type ApiResponse<T = void> = {
  success: boolean;
  message: string;
  data: T;
};

export type UserSession = typeof authClient.$Infer.Session.user;

export type Message = {
  success: boolean;
  message: string;
};

export type ReceiptCategory = (typeof RECEIPT_CATEGORIES)[number];

export type Receipt = {
  id: number;
  merchant: string;
  amount: number;
  receipt_date: Date;
  category: ReceiptCategory;
  currency: string;
};

export type ReceiptsPage = {
  receipts: Receipt[];
  nextCursor: string | null;
  hasNextPage: boolean;
};

export type Preferences = {
  id: number;
  currency: string;
};

export type AnalyticsSummary = {
  total_amount: number;
  total_receipts: number;
  average: number;
};

export type MonthlySpending = {
  month: number;
  total: number;
};

export type CategorySpending = {
  category: ReceiptCategory;
  total: number;
};

export type ReceiptPayload = {
  merchant: string;
  amount: number;
  date: string;
  category: ReceiptCategory;
  currency: string;
};

export type SecuritySection = "email" | "password" | "session" | null;
export type SecurityContextState = {
  activeSection: SecuritySection;
  setActiveSection: React.Dispatch<React.SetStateAction<SecuritySection>>;
};
