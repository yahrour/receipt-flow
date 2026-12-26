import { env } from "@/config/env";
import type {
  AnalyticsSummary,
  ApiResponse,
  CategorySpending,
  MonthlySpending,
  Preferences,
  Receipt,
  ReceiptPayload,
  ReceiptsPage,
} from "@/types";

const DEFAULT_TIMEOUT_MS = 10_000;
const ANALYZE_TIMEOUT_MS = 120_000;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${env.API_BASE_URL}${path}`, {
    credentials: "include",
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    ...options,
    headers,
  });

  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.message || "Request failed", res.status);
  }

  return json as ApiResponse<T>;
}

export const fetchUserPreferences = () =>
  request<Preferences>("/api/preferences");

export const updatePreferences = (currency: string) =>
  request("/api/preferences", {
    method: "PATCH",
    body: JSON.stringify({ currency }),
  });

export const fetchAnalyticsSummary = (
  month: number | null,
  year: number | null,
) => {
  const params = new URLSearchParams();
  if (month) params.set("month", month.toString());
  if (year) params.set("year", year.toString());
  return request<AnalyticsSummary>(
    `/api/analytics/summary?${params.toString()}`,
  );
};

export const fetchReceipts = (
  search: string | null,
  category: string | null,
  date: Date,
  nextCursor: string | null = null,
) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  params.set("date", date.toISOString());
  if (nextCursor) params.set("nextCursor", nextCursor);
  return request<ReceiptsPage>(`/api/receipts?${params.toString()}`);
};

export const fetchUserMonthlySpending = (year: number | null) => {
  const params = new URLSearchParams();
  if (year) params.set("year", year.toString());
  return request<MonthlySpending[]>(
    `/api/analytics/months-spending?${params.toString()}`,
  );
};

export const fetchUserCategorySpending = (
  month: number | null,
  year: number | null,
) => {
  const params = new URLSearchParams();
  if (month) params.set("month", month.toString());
  if (year) params.set("year", year.toString());
  return request<CategorySpending[]>(
    `/api/analytics/category-spending?${params.toString()}`,
  );
};

export const analyzeReceipt = (file: File) => {
  const formData = new FormData();
  formData.append("receipt", file);
  return request<ReceiptPayload>("/api/receipts/analyze", {
    method: "POST",
    body: formData,
    signal: AbortSignal.timeout(ANALYZE_TIMEOUT_MS),
  });
};

export const saveReceipt = (payload: ReceiptPayload) =>
  request<Receipt>("/api/receipts", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateReceipt = (id: number, payload: Partial<ReceiptPayload>) =>
  request<Receipt>(`/api/receipts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const deleteReceipt = (id: number) =>
  request(`/api/receipts/${id}`, { method: "DELETE" });

export const changeEmail = (payload: {
  newEmail: string;
  currentPassword: string;
}) =>
  request("/api/users/email", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
